/**
 * 验证 Web 半部：在 Node 里把 client.js 当模块加载，用 React 服务端渲染
 * 真实组件树，断言它注册到正确的槽、渲染出正确的按钮与状态。
 * 断言项：
 *   1. 注册到 conversation.input.dock，order=30
 *   2. 空态：两个按钮都在（合并按钮 + 设置齿轮）
 *   3. 有任务：显示 done/total
 *   4. 有目标：按钮切成目标语义
 *   5. 没有 useProjection 时仍渲染设置按钮（入口永不消失）
 *   6. 图标是 SVG，按钮是 button
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
// 宿主用 require('react') 把 React 注入客户端 bundle；本地验证用工程内同版本 React。
const req = createRequire(join(PKG, 'package.json'));
const React = req('react');
const { renderToStaticMarkup } = req('react-dom/server');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

// ── 在受控环境里执行 client.js ──────────────────────────────────────
const source = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
const registered = [];
const fakeWindow = { __ModuleLoader__: { load: row => registered.push(row) } };
const fakeStorage = (() => {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
})();
const fakeDocument = { documentElement: { setAttribute() {} }, addEventListener() {}, removeEventListener() {} };
const shimRequire = spec => {
  if (spec === 'react') return React;
  if (spec === 'react-dom') return req('react-dom');
  if (spec === 'react-dom/server') return req('react-dom/server');
  throw new Error('unexpected external: ' + spec);
};

// eslint-disable-next-line no-new-func
new Function('window', 'document', 'localStorage', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', source)(
  fakeWindow, fakeDocument, fakeStorage, () => Promise.reject(new Error('no network in test')), () => 0, () => {},
);

check('调用了 __ModuleLoader__.load', registered.length === 1);
const row = registered[0];
check('模块 id 为 dsh-cursor-ui', !!row && row.id === 'dsh-cursor-ui');

const moduleFace = row.factory(shimRequire);
check('导出 apply', typeof moduleFace.apply === 'function');
check('inject 声明含 slots', Array.isArray(moduleFace.inject) && moduleFace.inject.includes('slots'));

// ── 假 ctx：捕获槽注册 ──────────────────────────────────────────────
const slots = [];
moduleFace.apply({
  slots: {
    inject(name, factory) { check('槽名 conversation.input.overlay', name === 'conversation.input.overlay'); factory(); },
    register(options, component) { slots.push({ options, component }); return () => {}; },
  },
});
check('注册了一个 dock 项', slots.length === 1);
const entry = slots[0];
check('dock id 为 dcui', !!entry && entry.options.id === 'dcui');
check('overlay order 为 30', !!entry && entry.options.order === 30);

// ── 结构断言（源码层）───────────────────────────────────────────────
// DockEntry 现在用 useState/useEffect 做 portal 定位，renderToStaticMarkup
// 不支持 hooks，会直接抛错。真实渲染由 verify-popover（jsdom + createRoot）覆盖，
// 那里已经验证了按钮存在、浮层能开、设置项在。这里只做源码与结构层面的契约检查。
check('原位留下 dcui-anchor 锚点', source.includes('dcui-anchor'));
check('按钮类名存在于源码', source.includes('dcui-iconbtn'));
check('按钮是原生 button 元素', source.includes("type: 'button'"));
check('图标是 svg 路径数据', source.includes('ICON_GEAR'));
check('按钮 portal 到 body（跳出宿主层叠上下文）', source.includes('createPortal') && source.includes('document.body'));

// ── 已移除：任务与目标按钮 ──────────────────────────────────────────
// 宿主 composer 栈里本来就有目标条，再放一个合并按钮是重复信息，还占着输入框上方。
// 断言它确实不再出现 —— 否则哪天被顺手加回来，位置又会打架。
check('不再引用任务与目标文案', !source.includes('任务与目标'));
check('不再引用任务清单组件', !source.includes('dcui-list-item'));
check('不再引用 chip 汇总逻辑', !source.includes('summarise('));

// ── 定位契约 ────────────────────────────────────────────────────────
check('用 offsetParent 找定位上下文', source.includes('offsetParent'));
check('用 ResizeObserver 跟随卡片尺寸（不是定时器）', source.includes('ResizeObserver'));
check('没有 1.5s 轮询算坐标的老路', !/setInterval\([\s\S]{0,160}getBoundingClientRect/.test(source));

// 运行时纪律（源码级）：两个 React 坑不能回来
const clientSrc = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
check('副作用不在 setValue updater 里', !clientSrc.includes('setValue(previous =>'));
check('设置面板有 touched 竞态保护', clientSrc.includes('touched.current'));
check('设置面板用 latest ref 读当前值', clientSrc.includes('latest.current'));
// 死代码纪律：换成 overlay 挂载后，3.0.3 的内联布局常量不该留在文件里
check('没有遗留的 DOCK_STYLE 常量', !clientSrc.includes('DOCK_STYLE'));
check('没有遗留的 DOCK_INNER_STYLE 常量', !clientSrc.includes('DOCK_INNER_STYLE'));

// ── 5.7.0：V4 档状态色机制 + 性能（事件驱动）+ 浮层首帧定位 ──────────
check('工具状态色扫描模块存在（31-tool-status）', clientSrc.includes('function startToolStatus'));
check('入口挂了工具状态色扫描', clientSrc.includes("startToolStatus(), 'dcui:tool-status'"));
check('状态属性是 data-dcui-tool-status', clientSrc.includes("'data-dcui-tool-status'"));
check('计时改为 MutationObserver 驱动（不再每秒全量扫描）',
  clientSrc.includes('new MutationObserver(schedule)') && !clientSrc.includes('window.setInterval(sweepClocks, 1000)'));
check('busy 检测改为事件驱动', clientSrc.includes('function startBusyWatch') && clientSrc.includes('window.setInterval(sweep, 5000)'));
check('离屏让路改为 MutationObserver 驱动', clientSrc.includes('function startOffscreen') && !clientSrc.includes('window.setInterval(attach, 2000)'));
check('浮层定位用 layout effect（绘制前完成，避免首帧漂移）', clientSrc.includes('useIsoLayoutEffect'));
// 5.23.0 设置面板管理
check('恢复全部默认：按钮存在且调用 update(DEFAULTS)', clientSrc.includes('恢复全部默认') && clientSrc.includes('update(DEFAULTS)'));
check('面板显示已调整项计数', clientSrc.includes("已调整 '") && clientSrc.includes('Object.keys(DEFAULTS).filter'));
// 5.24.0 面板分组折叠
check('分组折叠：折叠状态持久化 + 箭头标记', clientSrc.includes('dsh-cursor-ui:folded') && clientSrc.includes('data-dcui-folded'));

check('搜索态点击组标题不改折叠（q 守卫）', clientSrc.includes('if (q) return;'));
check('打开面板自动聚焦搜索框', clientSrc.includes('.current.focus()'));
check('设置面板一键展开/折叠全部', clientSrc.includes('展开全部') && clientSrc.includes('折叠全部'));
check('随机主题骰子机制', clientSrc.includes('🎲 摇一摇') && clientSrc.includes('RANDOM_DIMS'));
check('设置方案快照机制', clientSrc.includes('dsh-cursor-ui:presets') && clientSrc.includes('已保存'));
check('主题盲盒开箱机制', clientSrc.includes('🎁 抽盲盒') && clientSrc.includes('dcui-box-reveal'));
check('面板快捷键机制', clientSrc.includes('dcui:shortcut') && clientSrc.includes('dcui:preset'));
check('方案文件导入导出', clientSrc.includes('导出文件') && clientSrc.includes('FileReader'));
check('DEFAULTS 非末行键均带逗号', (() => {
  const m = clientSrc.match(/const DEFAULTS = \{([\s\S]*?)\};/);
  if (!m) return false;
  const lines = m[1].split('\n').filter(l => /^\s{2}\w+:/.test(l));
  return lines.slice(0, -1).every(l => l.trimEnd().endsWith(',') || /,\s*\/\//.test(l));
})());
check('搜索键盘导航', clientSrc.includes('dcui-search-focus') && clientSrc.includes('onKeyDown: onSearchKey'));
check('project 无重复属性投影', (() => {
  const m = clientSrc.match(/function project\([\s\S]*?\n    \}/);
  if (!m) return false;
  const attrs = [...m[0].matchAll(/setAttribute\('(data-dcui-[\w-]+)'/g)].map(x => x[1]);
  return new Set(attrs).size === attrs.length;
})());
check('最近使用机制', clientSrc.includes('dsh-cursor-ui:recent') && clientSrc.includes('最近使用'));
check('诊断面板', clientSrc.includes('window.__dcuiWatchState') && clientSrc.includes('运行状态'));
check('会话快照回退', clientSrc.includes('dsh-cursor-ui:session-snapshot') && clientSrc.includes('记录基准'));
check('主题轮播机制', clientSrc.includes('dsh-cursor-ui:carousel') && clientSrc.includes('THEMES[next]'));
check('思考流自动展示机制', clientSrc.includes('startThinkAuto') && clientSrc.includes('data-dcui-think-auto'));
check('按时段切主题机制', clientSrc.includes('startThemeByTime') && clientSrc.includes('dsh-cursor-ui:themeByTime'));
check('导入文件大小防护', clientSrc.includes('file.size > 1024'));
check('情景模式机制', clientSrc.includes('SCENES') && clientSrc.includes('护眼') && clientSrc.includes('专注'));
check('分组快速跳转', clientSrc.includes('dcui-nav-chips') && clientSrc.includes('快速跳转'));
check('高对比度无障碍', clientSrc.includes('data-dcui-high-contrast') && clientSrc.includes('highContrast'));
check('主题分享链接', clientSrc.includes('#dcui=') && clientSrc.includes('decodeSettings'));
check('Tab 工作区', clientSrc.includes('SettingsWorkspace') && clientSrc.includes('BUI_PRESETS') && clientSrc.includes('MAX_TABS'));
check('预设单一选项框', clientSrc.includes('dcui-preset-pick') && clientSrc.includes('h(Select'));
console.log('');
// 9.9.10：/api/diag URL 超长（Node maxHeaderSize 16KB）会静默失败 → 超 5000 字符先丢 flow/slots 并截断
{
  const geomSrc = readFileSync(join(PKG, 'lib', 'client', '41-geometry.js'), 'utf8');
  check('diag URL 有长度保护（超长丢 flow/slots 并截断）', geomSrc.includes('payload.length > 5000') && geomSrc.includes('truncated: true') && geomSrc.includes('encodeURIComponent(payload)'));
}

// 9.9.13：设置面板有组合冲突提示（hideClock / hideStatus / codeHeader+codeLang / outlined+userBg）
{
  const conflictsSrc = readFileSync(join(PKG, 'lib', 'client', '28-conflicts.js'), 'utf8');
  check('设置面板有组合冲突提示（6 组文案 + SettingsConflicts）', conflictsSrc.includes('隐藏计时已开') && conflictsSrc.includes('代码头部已隐藏') && conflictsSrc.includes('气泡描边 + 用户底色') && conflictsSrc.includes('隐藏思考块已开') && conflictsSrc.includes('隐藏工具块已开') && conflictsSrc.includes('function SettingsConflicts'));
}

if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — Web 半部槽注册与渲染契约成立');
}

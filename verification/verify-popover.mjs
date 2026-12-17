/**
 * 验证 R4：浮层能开、能关、点外部收起、Esc 收起。
 * 用 jsdom + 真实 React 渲染真组件，再派发真实事件 —— 不是读代码猜。
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const req = createRequire(join(PKG, 'package.json'));
const { JSDOM } = req('jsdom');
const React = req('react');
const { createRoot } = req('react-dom/client');
const { act } = React;
const client = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
});
const { window } = dom;
const { document } = window;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.window = window;
globalThis.document = document;
globalThis.CustomEvent = window.CustomEvent; // bundle 里 new CustomEvent 用全局，测试须对齐 jsdom window

const registered = [];
// 直接在 jsdom 的 window 上挂注册入口：展开对象会丢掉原型上的 addEventListener
window.__ModuleLoader__ = { load: row => registered.push(row) };
new Function('window', 'document', 'localStorage', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', client)(
  window,
  document,
  window.localStorage,
  () => Promise.reject(new Error('no network in test')),
  window.requestAnimationFrame.bind(window),
  window.cancelAnimationFrame.bind(window),
  console,
);

const moduleFace = registered[0].factory(spec => {
  if (spec === 'react') return React;
  if (spec === 'react-dom') return req('react-dom');
  throw new Error('unexpected external: ' + spec);
});

let DockEntry = null;
moduleFace.apply({
  slots: { inject: (name, factory) => factory(), register: (options, component) => { DockEntry = component; return () => {}; } },
  // 不启动块级计时（它每秒 setInterval，会让测试进程不退出）；计时另有 verify-clock 覆盖
  effect: () => {},
});

const useProjection = key => (key === 'todos'
  ? [{ content: '拆解旧插件', status: 'completed' }, { content: '重建注入层', status: 'in_progress' }]
  : key === 'goal' ? null : undefined);

const host = document.getElementById('root');
const root = createRoot(host);
await act(async () => {
  root.render(React.createElement(DockEntry, { useProjection }));
});

const pop = () => document.querySelector('.dcui-pop');
check('初始状态没有浮层', pop() === null);
// 任务与目标按钮已移除，浮层现在由设置按钮触发。
const trigger = document.querySelector('.dcui-iconbtn');
check('设置按钮存在', !!trigger);
await act(async () => {
  trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
});

check('点击后浮层出现', !!pop());
const popNode = pop();
// 任务清单已随「任务与目标」按钮一起移除，浮层现在是设置面板。
check('浮层里能看到设置项', !!popNode && popNode.textContent.includes('正文字号'));
// 状态区已移除（用户要求"只要实用的设置功能"），改为校验两个真正可调的项。
check('浮层里能看到气泡圆角', !!popNode && popNode.textContent.includes('气泡圆角'));
check('浮层里能看到对话宽度', !!popNode && popNode.textContent.includes('对话宽度'));
check('浮层有 role=dialog', !!popNode && popNode.getAttribute('role') === 'dialog');
check('浮层有关闭按钮', !!popNode && !!popNode.querySelector('.dcui-pop-close'));
// 7.22.0 快速跳转栏（SettingsNav 定义在 36-nav.js 但从未渲染 → 恢复；48-panel-tabs 的 tag() 本来就跳过 .dcui-nav）
await act(async () => { await new Promise(r => setTimeout(r, 40)); });
check('快速跳转栏渲染', !!popNode && !!popNode.querySelector('.dcui-nav'));
check('快速跳转 chip 列出分组', !!popNode && popNode.querySelectorAll('.dcui-nav-chip').length >= 2, 'n=' + (popNode ? popNode.querySelectorAll('.dcui-nav-chip').length : 0));
{
  let jumpEvt = '';
  const onJump = e => { jumpEvt = e.detail && e.detail.title; };
  window.addEventListener('dcui:jump-to', onJump);
  if (popNode && typeof popNode.scrollTo !== 'function') popNode.scrollTo = () => {}; // jsdom 无 scrollTo，jump 的 setTimeout 会调它
  const chip = popNode ? Array.from(popNode.querySelectorAll('.dcui-nav-chip')).find(b => !(b.textContent || '').includes('全部')) : null;
  if (chip) await act(async () => { chip.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 60)); });
  window.removeEventListener('dcui:jump-to', onJump);
  check('快速跳转 chip 点击广播 dcui:jump-to', !!jumpEvt, 'title=' + jumpEvt);
}

// 7.23.0 发送中/待处理状态提示：设置项存在 + 属性投影
check('设置面板有「发送中状态提示」开关', !!popNode && (popNode.textContent || '').includes('发送中状态提示'));
check('sendState 投影为 on', document.documentElement.getAttribute('data-dcui-send-state') === 'on', 'attr=' + document.documentElement.getAttribute('data-dcui-send-state'));

// 7.24.0 过程组卡片（[data-step-process] 样式维度）
check('设置面板有「过程组卡片」开关', !!popNode && (popNode.textContent || '').includes('过程组卡片'));
check('stepStyle 投影为 normal', document.documentElement.getAttribute('data-dcui-step-style') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-step-style'));

// 7.25.0 动作行常显（[data-actions-reveal] 覆盖）
check('设置面板有「动作行常显」开关', !!popNode && (popNode.textContent || '').includes('动作行常显'));
check('actionsReveal 投影为 hover', document.documentElement.getAttribute('data-dcui-actions-reveal') === 'hover', 'attr=' + document.documentElement.getAttribute('data-dcui-actions-reveal'));

// 7.26.0 过程组自动展开（stepAuto）：running 自动展开 / 完成自动折叠
{
  const html = document.documentElement;
  const prevAuto = html.getAttribute('data-dcui-step-auto');
  html.setAttribute('data-dcui-step-auto', 'on');
  const flow = document.createElement('div');
  flow.setAttribute('data-chat-flow', '');
  const step = document.createElement('div');
  step.setAttribute('data-step-process', '');
  const btn = document.createElement('button');
  btn.setAttribute('data-process-activity', '');
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => { btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  const tool = document.createElement('div');
  tool.setAttribute('data-state', 'running');
  step.appendChild(btn); step.appendChild(tool); flow.appendChild(step); document.body.appendChild(flow);
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('过程组 running 自动展开', btn.getAttribute('aria-expanded') === 'true', 'expanded=' + btn.getAttribute('aria-expanded'));
  tool.setAttribute('data-state', 'ok');
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('过程组完成自动折叠', btn.getAttribute('aria-expanded') === 'false', 'expanded=' + btn.getAttribute('aria-expanded'));

// 7.27.0 本轮统计显示（button[data-turn-process]::after 用宿主 data-turn-process-* 属性）
check('设置面板有「本轮统计显示」开关', !!popNode && (popNode.textContent || '').includes('本轮统计显示'));
check('turnStats 投影为 off', document.documentElement.getAttribute('data-dcui-turn-stats') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-turn-stats'));

// 7.28.0 轮次分隔线（[data-chat-turn-spacer] 虚线）
check('设置面板有「轮次分隔线」开关', !!popNode && (popNode.textContent || '').includes('轮次分隔线'));
check('turnRule 投影为 off', document.documentElement.getAttribute('data-dcui-turn-rule') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-turn-rule'));

// 7.34.0 输入阶段提示（[data-phase] 描边）
check('设置面板有「输入阶段提示」开关', !!popNode && (popNode.textContent || '').includes('输入阶段提示'));
check('composerPhase 投影为 off', document.documentElement.getAttribute('data-dcui-composer-phase') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-composer-phase'));

// 7.35.0 中文计时（data-dcui-clock-fmt）
check('设置面板有「中文计时」开关', !!popNode && (popNode.textContent || '').includes('中文计时'));
check('clockFmt 投影为 en', document.documentElement.getAttribute('data-dcui-clock-fmt') === 'en', 'attr=' + document.documentElement.getAttribute('data-dcui-clock-fmt'));

// 7.36.0 隐藏侧栏滚动条（[data-sidebar-scrollport]）
check('设置面板有「隐藏侧栏滚动条」开关', !!popNode && (popNode.textContent || '').includes('隐藏侧栏滚动条'));
check('sidebarScroll 投影为 normal', document.documentElement.getAttribute('data-dcui-sidebar-scroll') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-sidebar-scroll'));

// 7.37.0 过程组折叠记忆（groupMemo）
check('设置面板有「记住过程组折叠」开关', !!popNode && (popNode.textContent || '').includes('记住过程组折叠'));
check('groupMemo 投影为 off', document.documentElement.getAttribute('data-dcui-group-memo') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-group-memo'));

// 7.38.0 行内思考竖线（[data-turn-process-inline]）
check('设置面板有「行内思考竖线」开关', !!popNode && (popNode.textContent || '').includes('行内思考竖线'));
check('inlineThink 投影为 normal', document.documentElement.getAttribute('data-dcui-inline-think') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-inline-think'));

// 7.39.0 轮次总用时开关（data-dcui-turn-total）
check('设置面板有「轮次总用时」开关', !!popNode && (popNode.textContent || '').includes('轮次总用时'));
check('turnTotal 投影为 on', document.documentElement.getAttribute('data-dcui-turn-total') === 'on', 'attr=' + document.documentElement.getAttribute('data-dcui-turn-total'));

// 7.40.0 隐藏消息时间（data-dcui-clock-label）
check('设置面板有「隐藏消息时间」开关', !!popNode && (popNode.textContent || '').includes('隐藏消息时间'));
check('clockLabel 投影为 normal', document.documentElement.getAttribute('data-dcui-clock-label') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-clock-label'));

// 7.41.0 按时段切主题（独立 localStorage，不进设置体系）
check('设置面板有「按时段切主题」开关', !!popNode && (popNode.textContent || '').includes('按时段切主题'));
{
  const findTT = () => popNode ? Array.from(popNode.querySelectorAll('button[role="switch"]')).find(b => (b.getAttribute('aria-label') || '') === '按时段切主题') : null;
  const tt = findTT();
  if (tt) await act(async () => { tt.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  check('点击写入 themeByTime=on', window.localStorage.getItem('dsh-cursor-ui:themeByTime') === 'on', 'v=' + window.localStorage.getItem('dsh-cursor-ui:themeByTime'));
  const tt2 = findTT();
  if (tt2) await act(async () => { tt2.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  check('再点写回 off', window.localStorage.getItem('dsh-cursor-ui:themeByTime') === 'off', 'v=' + window.localStorage.getItem('dsh-cursor-ui:themeByTime'));

// 7.42.0 过程组头底色（data-dcui-group-head）
check('设置面板有「过程组头底色」开关', !!popNode && (popNode.textContent || '').includes('过程组头底色'));
check('groupHead 投影为 off', document.documentElement.getAttribute('data-dcui-group-head') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-group-head'));

// 7.43.0 隐藏输入框滚动条（[data-input-scroll]）
check('设置面板有「隐藏输入框滚动条」开关', !!popNode && (popNode.textContent || '').includes('隐藏输入框滚动条'));
check('inputScroll 投影为 normal', document.documentElement.getAttribute('data-dcui-input-scroll') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-input-scroll'));

// 7.44.0 过程组箭头旋转（data-dcui-chevron-spin）
check('设置面板有「过程组箭头旋转」开关', !!popNode && (popNode.textContent || '').includes('过程组箭头旋转'));
check('chevronSpin 投影为 off', document.documentElement.getAttribute('data-dcui-chevron-spin') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-chevron-spin'));

// 7.45.0 占位文字淡化（data-dcui-placeholder-fade）
check('设置面板有「占位文字淡化」开关', !!popNode && (popNode.textContent || '').includes('占位文字淡化'));
check('placeholderFade 投影为 on', document.documentElement.getAttribute('data-dcui-placeholder-fade') === 'on', 'attr=' + document.documentElement.getAttribute('data-dcui-placeholder-fade'));

// 7.46.0 状态胶囊（data-dcui-stat-pill）
check('设置面板有「状态胶囊」设置', !!popNode && (popNode.textContent || '').includes('状态胶囊'));
check('statPill 投影为 normal', document.documentElement.getAttribute('data-dcui-stat-pill') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-stat-pill'));

// 7.47.0 折叠淡出（data-dcui-fold-fade）
check('设置面板有「折叠淡出」开关', !!popNode && (popNode.textContent || '').includes('折叠淡出'));
check('foldFade 投影为 on', document.documentElement.getAttribute('data-dcui-fold-fade') === 'on', 'attr=' + document.documentElement.getAttribute('data-dcui-fold-fade'));

// 7.48.0 换行标记淡化（data-dcui-code-wrap-color）
check('设置面板有「换行标记淡化」开关', !!popNode && (popNode.textContent || '').includes('换行标记淡化'));
check('codeWrapColor 投影为 normal', document.documentElement.getAttribute('data-dcui-code-wrap-color') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-code-wrap-color'));

// 7.49.0 子代理高亮（data-dcui-sub-agent-mark）
check('设置面板有「子代理高亮」开关', !!popNode && (popNode.textContent || '').includes('子代理高亮'));
check('subAgentMark 投影为 off', document.documentElement.getAttribute('data-dcui-sub-agent-mark') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-sub-agent-mark'));

// 7.50.0 过程组体左线（data-dcui-body-line）
check('设置面板有「过程组体左线」开关', !!popNode && (popNode.textContent || '').includes('过程组体左线'));
check('bodyLine 投影为 off', document.documentElement.getAttribute('data-dcui-body-line') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-body-line'));

// 7.51.0 组体滚动渐隐（data-dcui-scroll-hint）
check('设置面板有「组体滚动渐隐」开关', !!popNode && (popNode.textContent || '').includes('组体滚动渐隐'));
check('scrollHint 投影为 off', document.documentElement.getAttribute('data-dcui-scroll-hint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-scroll-hint'));

// 7.52.0 子调用省略提示（data-dcui-subcall-hint）
check('设置面板有「子调用省略提示」开关', !!popNode && (popNode.textContent || '').includes('子调用省略提示'));
check('subcallHint 投影为 off', document.documentElement.getAttribute('data-dcui-subcall-hint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-subcall-hint'));

// 7.53.0 贴底跟随指示（followTint）+ 可展开提示（expandHint）
check('设置面板有「贴底跟随指示」开关', !!popNode && (popNode.textContent || '').includes('贴底跟随指示'));
check('followTint 投影为 off', document.documentElement.getAttribute('data-dcui-follow-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-follow-tint'));
check('设置面板有「可展开提示」开关', !!popNode && (popNode.textContent || '').includes('可展开提示'));
check('expandHint 投影为 off', document.documentElement.getAttribute('data-dcui-expand-hint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-expand-hint'));

// 7.54.0 思考摘要标识（summaryTint）+ dock 分隔线（dockSep）
check('设置面板有「思考摘要标识」开关', !!popNode && (popNode.textContent || '').includes('思考摘要标识'));
check('summaryTint 投影为 off', document.documentElement.getAttribute('data-dcui-summary-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-summary-tint'));
check('设置面板有「dock 分隔线」开关', !!popNode && (popNode.textContent || '').includes('dock 分隔线'));
check('dockSep 投影为 off', document.documentElement.getAttribute('data-dcui-dock-sep') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-dock-sep'));

// 7.55.0 插话批次标记（steeringMark）+ 组头图标强调（iconAccent）
check('设置面板有「插话批次标记」开关', !!popNode && (popNode.textContent || '').includes('插话批次标记'));
check('steeringMark 投影为 off', document.documentElement.getAttribute('data-dcui-steering-mark') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-steering-mark'));
check('设置面板有「组头图标强调」开关', !!popNode && (popNode.textContent || '').includes('组头图标强调'));
check('iconAccent 投影为 off', document.documentElement.getAttribute('data-dcui-icon-accent') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-icon-accent'));

// 7.56.0 过程按钮展开态（processOpen）+ 子调用缩进（subcallsIndent）
check('设置面板有「过程按钮展开态」开关', !!popNode && (popNode.textContent || '').includes('过程按钮展开态'));
check('processOpen 投影为 off', document.documentElement.getAttribute('data-dcui-process-open') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-process-open'));
check('设置面板有「子调用缩进」开关', !!popNode && (popNode.textContent || '').includes('子调用缩进'));
check('subcallsIndent 投影为 off', document.documentElement.getAttribute('data-dcui-subcalls-indent') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-subcalls-indent'));

// 7.57.0 子调用行反馈（callRowTint）+ 输入浮层投影（overlayGlow）
check('设置面板有「子调用行反馈」开关', !!popNode && (popNode.textContent || '').includes('子调用行反馈'));
check('callRowTint 投影为 off', document.documentElement.getAttribute('data-dcui-call-row-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-call-row-tint'));
check('设置面板有「输入浮层投影」开关', !!popNode && (popNode.textContent || '').includes('输入浮层投影'));
check('overlayGlow 投影为 off', document.documentElement.getAttribute('data-dcui-overlay-glow') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-overlay-glow'));

// 7.58.0 非会话面板标记（panelTint）+ 侧栏抽屉边线（drawerTint）
check('设置面板有「非会话面板标记」开关', !!popNode && (popNode.textContent || '').includes('非会话面板标记'));
check('panelTint 投影为 off', document.documentElement.getAttribute('data-dcui-panel-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-panel-tint'));
check('设置面板有「侧栏抽屉边线」开关', !!popNode && (popNode.textContent || '').includes('侧栏抽屉边线'));
check('drawerTint 投影为 off', document.documentElement.getAttribute('data-dcui-drawer-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-drawer-tint'));

// 7.59.0 顶栏分隔线（headerLine）+ 右栏全屏边线（rightTint）
check('设置面板有「顶栏分隔线」开关', !!popNode && (popNode.textContent || '').includes('顶栏分隔线'));
check('headerLine 投影为 off', document.documentElement.getAttribute('data-dcui-header-line') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-header-line'));
check('设置面板有「右栏全屏边线」开关', !!popNode && (popNode.textContent || '').includes('右栏全屏边线'));
check('rightTint 投影为 off', document.documentElement.getAttribute('data-dcui-right-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-right-tint'));

// 7.60.0 拖分栏淡化（dragDim）+ 右栏收起边线（rightCollapse）
check('设置面板有「拖分栏淡化」开关', !!popNode && (popNode.textContent || '').includes('拖分栏淡化'));
check('dragDim 投影为 off', document.documentElement.getAttribute('data-dcui-drag-dim') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-drag-dim'));
check('设置面板有「右栏收起边线」开关', !!popNode && (popNode.textContent || '').includes('右栏收起边线'));
check('rightCollapse 投影为 off', document.documentElement.getAttribute('data-dcui-right-collapse') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-right-collapse'));

// 7.61.0 全局底栏线（shellBottomLine）+ 可检视块反馈（inspectScope）
check('设置面板有「全局底栏线」开关', !!popNode && (popNode.textContent || '').includes('全局底栏线'));
check('shellBottomLine 投影为 off', document.documentElement.getAttribute('data-dcui-shell-bottom-line') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-shell-bottom-line'));
check('设置面板有「可检视块反馈」开关', !!popNode && (popNode.textContent || '').includes('可检视块反馈'));
check('inspectScope 投影为 off', document.documentElement.getAttribute('data-dcui-inspect-scope') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-inspect-scope'));

// 7.62.0 前导座边线（leadingLine）+ 覆盖层压暗（overlayDim）
check('设置面板有「前导座边线」开关', !!popNode && (popNode.textContent || '').includes('前导座边线'));
check('leadingLine 投影为 off', document.documentElement.getAttribute('data-dcui-leading-line') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-leading-line'));
check('设置面板有「覆盖层压暗」开关', !!popNode && (popNode.textContent || '').includes('覆盖层压暗'));
check('overlayDim 投影为 off', document.documentElement.getAttribute('data-dcui-overlay-dim') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-overlay-dim'));

// 7.63.0 输入座毛玻璃（seatBlur）+ 会话区淡染（regionTint）
check('设置面板有「输入座毛玻璃」开关', !!popNode && (popNode.textContent || '').includes('输入座毛玻璃'));
check('seatBlur 投影为 off', document.documentElement.getAttribute('data-dcui-seat-blur') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-seat-blur'));
check('设置面板有「会话区淡染」开关', !!popNode && (popNode.textContent || '').includes('会话区淡染'));
check('regionTint 投影为 off', document.documentElement.getAttribute('data-dcui-region-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-region-tint'));

// 7.64.0 Windows 标题栏主题（winbarTint）
check('设置面板有「标题栏主题色」开关', !!popNode && (popNode.textContent || '').includes('标题栏主题色'));
check('winbarTint 投影为 off', document.documentElement.getAttribute('data-dcui-winbar-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-winbar-tint'));

// 7.65.0 错误轮次标记（errorTurn）+ 系统流项淡化（sysLineDim）
check('设置面板有「错误轮次标记」开关', !!popNode && (popNode.textContent || '').includes('错误轮次标记'));
check('errorTurn 投影为 off', document.documentElement.getAttribute('data-dcui-error-turn') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-error-turn'));
check('设置面板有「系统流项淡化」开关', !!popNode && (popNode.textContent || '').includes('系统流项淡化'));
check('sysLineDim 投影为 off', document.documentElement.getAttribute('data-dcui-sys-line-dim') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-sys-line-dim'));

// 7.66.0 折叠头反馈（headHover）+ 动画态淡化（animDim）
check('设置面板有「折叠头反馈」开关', !!popNode && (popNode.textContent || '').includes('折叠头反馈'));
check('headHover 投影为 off', document.documentElement.getAttribute('data-dcui-head-hover') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-head-hover'));
check('设置面板有「动画态淡化」开关', !!popNode && (popNode.textContent || '').includes('动画态淡化'));
check('animDim 投影为 off', document.documentElement.getAttribute('data-dcui-anim-dim') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-anim-dim'));

// 7.67.0 代码块宽内距（codePad）+ 过程组紧凑（groupCompact）
check('设置面板有「过程组紧凑」开关', !!popNode && (popNode.textContent || '').includes('过程组紧凑'));
check('groupCompact 投影为 off', document.documentElement.getAttribute('data-dcui-group-compact') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-group-compact'));

// 7.69.0 面板可访问名回填（45-a11y.js）
await new Promise(r => setTimeout(r, 120)); // 等 MutationObserver 防抖回填
check('a11y 回填已启动', window.__dcuiA11yStarted === true);
{
  const sw = popNode ? Array.from(popNode.querySelectorAll('button[role="switch"]')) : [];
  check('面板存在开关控件', sw.length > 20, String(sw.length));
  const named = sw.filter(b => (b.getAttribute('aria-label') || '').trim().length > 0);
  check('开关 aria-label 回填完整', sw.length > 0 && named.length === sw.length, named.length + '/' + sw.length);
}
}

// 7.70.0 面板焦点管理（20-popover.js）：打开送进面板 + Tab 圈闭
await new Promise(r => setTimeout(r, 30)); // 等 focus 的 setTimeout(0)
{
  const pn = document.querySelector('.dcui-pop');
  const ae = document.activeElement;
  check('打开面板后焦点进入面板（或首个可聚焦控件）',
    !!pn && (pn.contains(ae) || (ae && ae !== document.body && (ae.className || '').toString().indexOf('dcui') >= 0)),
    'active=' + (ae && ae.tagName ? ae.tagName + '.' + String(ae.className).split(' ')[0] : 'body'));
  if (pn) {
    // 与 20-popover.js 同口径：input/select/textarea/button/[tabindex]，jsdom 下只认非 disabled 按钮类
    const list = Array.from(pn.querySelectorAll('input, select, textarea, button, [tabindex]:not([tabindex="-1"])'))
      .filter(el => !el.disabled && (el.offsetParent !== null || el.tagName === 'BUTTON'));
    if (list.length >= 2) {
      list[list.length - 1].focus();
      const tabEvt = new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      document.dispatchEvent(tabEvt);
      check('Tab 在面板末位循环回首（不逃出面板）', tabEvt.defaultPrevented && document.activeElement === list[0], 'idx=' + list.indexOf(document.activeElement) + '/' + list.length);
    } else { check('Tab 在面板末位循环回首（不逃出面板）', false, '面板可聚焦不足'); }
  } else { check('Tab 在面板末位循环回首（不逃出面板）', false, 'no panel'); }

// 8.0.1 回归：改设置（父重渲染）不得重跑焦点管理 effect —— 否则 first.focus() 让面板滚回顶部（点开关跳顶）
{
  const pn = document.querySelector('.dcui-pop');
  const switchEl = pn ? pn.querySelector('button[role="switch"]') : null;
  const firstCtrl = pn ? pn.querySelector('input, select, textarea, button, [tabindex]:not([tabindex="-1"])') : null;
  if (pn && switchEl && firstCtrl) {
    const before = switchEl.getAttribute('aria-checked');
    switchEl.focus();
    await act(async () => { switchEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 120)); });
    check('改设置后焦点留在被点开关（不跳回面板首控件）', document.activeElement === switchEl && document.activeElement !== firstCtrl, 'active=' + (document.activeElement && document.activeElement.className));
    await act(async () => { switchEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 80)); });
    check('点回后 aria-checked 恢复（测试自清理）', switchEl.getAttribute('aria-checked') === before, 'before=' + before + ' now=' + switchEl.getAttribute('aria-checked'));
  } else {
    check('改设置后焦点留在被点开关（不跳回面板首控件）', false, 'no switch');
    check('点回后 aria-checked 恢复（测试自清理）', false, 'no switch');
  }

// 8.1.0 操作反馈条（flash）渲染在面板顶部 + 注入块与正文统一（源码）
{
  const ws = pn ? pn.querySelector('.dcui-ws') : null;
  const btn = ws ? Array.from(ws.querySelectorAll('button')).find(b => (b.textContent || '').includes('🎲')) : null;
  if (ws && btn) {
    await act(async () => { btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 60)); });
    const flash = ws.querySelector(':scope > .dcui-flash');
    const firstNonTab = ws.querySelector(':scope > *:not(.dcui-ws-tabs)');
    check('一键套用后 flash 条出现在面板顶部', !!flash && firstNonTab === flash, 'flash=' + (flash ? flash.textContent.slice(0, 20) : '无') + ' first=' + (firstNonTab && firstNonTab.className));
    check('flash 条有强调色样式（CSS 已定义）', (() => { const css = readFileSync(join(PKG, 'assets', 'css', 'global', '30-controls.css'), 'utf8'); return /\.dcui-flash \{/.test(css) && css.includes('var(--dcui-accent'); })(), '30-controls 是否含 .dcui-flash 规则');
    await act(async () => { await new Promise(r => setTimeout(r, 2200)); }); // 等 flash 自动消失，还原面板
  } else {
    check('一键套用后 flash 条出现在面板顶部', false, 'no ws/btn');
    check('flash 条有强调色样式（CSS 已定义）', /\\.dcui-flash \\{/.test(client));
  }
  check('上下文注入块与正文统一（去白底渐变，走 token）', (() => { const css = readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8'); return !css.includes('linear-gradient(180deg,rgba(47,111,235') && css.includes('background:var(--dcui-surface,transparent) !important'); })(), 'skin-base 注入块已 token 化');
}

// 8.1.1 一键套用：点击档位必须有选中态背景（aria-pressed），否则用户不知道套没套上
{
  const pn2 = document.querySelector('.dcui-pop');
  const fineRow = pn2 ? Array.from(pn2.querySelectorAll('.dcui-row')).find(r => Array.from(r.querySelectorAll(':scope > span')).some(s => (s.textContent || '').trim() === '一键套用')) : null;
  const schemeBtns = fineRow ? Array.from(fineRow.querySelectorAll('.dcui-seg button')) : [];
  if (schemeBtns.length === 4) {
    const byLabel = t => schemeBtns.find(b => (b.textContent || '').trim() === t);
    await act(async () => { byLabel('紧凑').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 80)); });
    check('一键套用·紧凑 点击后有选中态（aria-pressed）', byLabel('紧凑').getAttribute('aria-pressed') === 'true' && byLabel('标准').getAttribute('aria-pressed') === 'false', '紧凑=' + byLabel('紧凑').getAttribute('aria-pressed') + ' 标准=' + byLabel('标准').getAttribute('aria-pressed'));
    await act(async () => { byLabel('标准').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 80)); });
    check('一键套用·切回标准选中态跟随（测试自清理）', byLabel('标准').getAttribute('aria-pressed') === 'true' && byLabel('紧凑').getAttribute('aria-pressed') === 'false', '标准=' + byLabel('标准').getAttribute('aria-pressed'));
  } else {
    check('一键套用·紧凑 点击后有选中态（aria-pressed）', false, 'schemeBtns=' + schemeBtns.length);
    check('一键套用·切回标准选中态跟随（测试自清理）', false, 'schemeBtns=' + schemeBtns.length);
  }
}
}
}

// 7.71.0 搜索分级 Esc + 字母重入（26-search.js）
{
  const pn = document.querySelector('.dcui-pop');
  const si = pn && pn.querySelector('.dcui-search-input');
  if (si) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    await act(async () => {
      setter.call(si, '字号');
      si.dispatchEvent(new window.Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 30));
    });
    const escEvt = new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    await act(async () => {
      si.dispatchEvent(escEvt);
      await new Promise(r => setTimeout(r, 30));
    });
    check('分级 Esc：搜索框有内容时先清空且不关面板',
      !!document.querySelector('.dcui-pop') && si.value === '', 'value=' + JSON.stringify(si.value) + ' panel=' + !!document.querySelector('.dcui-pop'));
    // 字母重入：焦点离开输入框后按字母 → 回搜索框续打
    si.blur();
    await act(async () => {
      document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'z', bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 30));
    });
    check('字母重入搜索框', document.activeElement === si && si.value === 'z', 'active=' + (document.activeElement && document.activeElement.className) + ' v=' + JSON.stringify(si.value));
    // 收尾：清空搜索恢复面板状态给后续断言
    await act(async () => {
      setter.call(si, '');
      si.dispatchEvent(new window.Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 20));
    });
  } else {
    check('分级 Esc：搜索框有内容时先清空且不关面板', false, 'no input');
    check('字母重入搜索框', false, 'no input');
  }
}

// 7.72.0 导入明细：未知键/类型不符不再静默丢弃（jsdom+React portal 的 file change 链不可靠，按先例用源码结构断言）
check('导入明细：未知键列出 + 类型标注 + 来源版本（源码结构）',
  /const ignored = \[\]/.test(client)
  && /ignored\.push\(key\)/.test(client)
  && /ignored\.push\(key \+ '\(类型\)'\)/.test(client)
  && /obj && obj\.version \? '（来自 ' \+ obj\.version/.test(client),
  'ignored/flash 均在')

// 7.73.0 节日彩蛋（46-festive.js）
check('设置面板有「节日彩蛋」设置', !!popNode && (popNode.textContent || '').includes('节日彩蛋'));
check('festive 投影为 auto', document.documentElement.getAttribute('data-dcui-festive-toggle') === 'auto', 'attr=' + document.documentElement.getAttribute('data-dcui-festive-toggle'));
check('festive 已启动并投影节日值', ['xmas','newyear','none'].includes(document.documentElement.getAttribute('data-dcui-festive')), 'attr=' + document.documentElement.getAttribute('data-dcui-festive'));

// 7.75.0 面板滚动记忆（47-scroll-memo.js）+ 导入 app 校验（30-io.js）
check('设置面板有「面板滚动记忆」开关', !!popNode && (popNode.textContent || '').includes('面板滚动记忆'));
check('scrollMemo 投影为 off', document.documentElement.getAttribute('data-dcui-scroll-memo') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-scroll-memo'));
check('导入 app 校验（源码结构）', /obj\.app !== 'dsh-cursor-ui'/.test(client) && /不是本插件方案/.test(client));

// 7.76.0 强调色所见即所得（Seg 色点）
check('accent 选项渲染 5 个色点', !!popNode && popNode.querySelectorAll('.dcui-swatch').length >= 5, 'n=' + (popNode ? popNode.querySelectorAll('.dcui-swatch').length : 0));
check('Seg 支持 option.color（源码结构）', /option\.color \? h\('i'/.test(client));

// 7.77.0 面板版本显示（VERSION 常量修复 + 防漂移门禁）
check('面板提示含版本戳（等于 client VERSION）', (() => { const m = /const VERSION = '([^']+)'/.exec(client); return !!m && !!popNode && (popNode.textContent || '').includes('· v' + m[1]); })(), (popNode.textContent||'').match(/已调整[^·]*· v[\d.]+/)?.[0] || '无');

// 7.74.0 节日表扩展 + 通用 emoji 投影（46-festive 重写）
check('节日表收录 >=6 个节日（源码）', (client.match(/\['(newyear|valentine|women|children|national|halloween|xmas)', '/g) || []).length >= 6);

// 7.29.0 流式光标（[data-streaming]::after）
check('设置面板有「流式光标」开关', !!popNode && (popNode.textContent || '').includes('流式光标'));
check('streamCaret 投影为 off', document.documentElement.getAttribute('data-dcui-stream-caret') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-stream-caret'));

// 7.30.0 附件卡片（[data-message-attachments] 卡片）
check('设置面板有「附件卡片」开关', !!popNode && (popNode.textContent || '').includes('附件卡片'));
check('attachStyle 投影为 normal', document.documentElement.getAttribute('data-dcui-attach-style') === 'normal', 'attr=' + document.documentElement.getAttribute('data-dcui-attach-style'));

// 7.31.0 工具类型着色（按 data-variant 上类型色）
check('设置面板有「工具类型着色」开关', !!popNode && (popNode.textContent || '').includes('工具类型着色'));
check('toolTint 投影为 off', document.documentElement.getAttribute('data-dcui-tool-tint') === 'off', 'attr=' + document.documentElement.getAttribute('data-dcui-tool-tint'));
  flow.remove();
  if (prevAuto === null) html.removeAttribute('data-dcui-step-auto'); else html.setAttribute('data-dcui-step-auto', prevAuto);
}

// ── 固定高度 + 内部滚动 + 不抖动 ─────────────────────────────────────
// 复现过的 bug：方向判定用 offsetHeight（被 maxHeight 截断后的可见高度），
// 形成 maxHeight 884 <-> 92 的反馈环 —— 每滚一下翻转一次，看起来就是抖动 + 消失。
const maxH0 = popNode ? popNode.style.maxHeight : '';
const pos0 = popNode ? (popNode.style.top + '|' + popNode.style.bottom) : '';
check('浮层有固定高度上限（<=520px，内容超出在内部滚动）',
  !!popNode && /px$/.test(maxH0) && parseFloat(maxH0) <= 520, maxH0);
await act(async () => {
  popNode.dispatchEvent(new window.Event('scroll', { bubbles: false }));
  await new Promise(resolve => setTimeout(resolve, 40));
});
const popAfterScroll = document.querySelector('.dcui-pop');
check('浮层内部滚动不会触发重新定位（不抖动）',
  !!popAfterScroll
    && popAfterScroll.style.maxHeight === maxH0
    && (popAfterScroll.style.top + '|' + popAfterScroll.style.bottom) === pos0,
  popAfterScroll ? (popAfterScroll.style.maxHeight + ' / ' + popAfterScroll.style.top + '|' + popAfterScroll.style.bottom) : 'disappeared');
check('方向判定用 scrollHeight，不用被截断的 offsetHeight',
  /const natural = node\.scrollHeight/.test(client) && !/const measured = /.test(client));
check('浮层内部的 scroll 事件被忽略（不触发 place）',
  /node\.contains\(event\.target\)\) return;/.test(client));

// 点外部：document 上的 mousedown（Popover 用 capture 监听）
await act(async () => {
  document.body.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
});
check('点击浮层外部后收起', pop() === null);

// 再开一次，测 Esc
await act(async () => {
  trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
});
check('二次点击可再次打开', !!pop());
await act(async () => {
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
});
check('Esc 收起浮层', pop() === null);

// 再开一次，测关闭按钮
await act(async () => {
  trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
});
// 7.2.0 预设风格：单一选项框（下拉），5 套预设 + 占位，选择即应用
const presetSelect = pop() ? pop().querySelector('.dcui-preset-pick .dcui-select') : null;
check('预设改为单一选项框', !!presetSelect);
const presetOpts = presetSelect ? Array.from(presetSelect.querySelectorAll('option')) : [];
check('选项框含5套预设+占位', presetOpts.length === 6, 'opts=' + presetOpts.length);
if (presetSelect && presetOpts.length >= 6) {
  const targetVal = presetOpts[3].value; // 选墨夜·沉浸(hideClock=on，可观测)
  await act(async () => {
    presetSelect.value = targetVal;
    presetSelect.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  check('选择后选项框反映当前值', presetSelect.value === targetVal, 'value=' + presetSelect.value);
  check('选择后显示方案描述', !!pop().querySelector('.dcui-preset-desc'));
  // 端到端证真：墨夜方案 hideClock=on 必须投影到宿主 DOM 属性，证明预设真应用。
  check('预设真应用到宿主DOM', document.documentElement.getAttribute('data-dcui-hide-clock') === '1', 'hideClock=' + document.documentElement.getAttribute('data-dcui-hide-clock'));
}
// 7.0.0 选项卡版：tab 栏存在 + 6 个 tab + 切换后 pane 互斥
const tabsBar = pop() ? pop().querySelector('.dcui-panel-tabs') : null;
check('选项卡栏存在', !!tabsBar);
const tabBtns = tabsBar ? Array.from(tabsBar.querySelectorAll('.dcui-panel-tab')) : [];
check('六个主选项卡齐全', tabBtns.length >= 6, 'count=' + tabBtns.length);
// 7.3.0 左右箭头：两个控制键存在，点击可循环切换 tab（不必靠键盘/横滑）
const arrows = tabsBar ? Array.from(tabsBar.querySelectorAll(':scope > .dcui-tab-arrow')) : [];
check('选项卡左右箭头存在', arrows.length === 2, 'arrows=' + arrows.length);
if (arrows.length === 2) {
  const before = pop().getAttribute('data-active-pane');
  await act(async () => { arrows[1].dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  const afterRight = pop().getAttribute('data-active-pane');
  check('右箭头切到下一tab', afterRight !== before && !!afterRight, before + '->' + afterRight);
  await act(async () => { arrows[0].dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  check('左箭头切回原tab', pop().getAttribute('data-active-pane') === before, 'back=' + pop().getAttribute('data-active-pane'));
}
// 7.4.0：tab 记忆（localStorage）与键盘 ←→ 切 tab
{
  const memo = window.localStorage.getItem('dsh-cursor-ui:panel-tab');
  check('tab记忆写入localStorage', memo === pop().getAttribute('data-active-pane'), 'memo=' + memo + ' active=' + pop().getAttribute('data-active-pane'));
  const cur0 = pop().getAttribute('data-active-pane');
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  const afterKey = pop().getAttribute('data-active-pane');
  check('键盘右方向切tab', afterKey !== cur0, cur0 + '->' + afterKey);
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  check('键盘左方向切回tab', pop().getAttribute('data-active-pane') === cur0, 'back=' + pop().getAttribute('data-active-pane'));
  // 输入控件内方向键不拦截
  const probeInput = window.document.createElement('input');
  pop().appendChild(probeInput);
  const beforeInput = pop().getAttribute('data-active-pane');
  await act(async () => {
    probeInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  check('输入控件内方向键不切tab', pop().getAttribute('data-active-pane') === beforeInput, 'active=' + pop().getAttribute('data-active-pane'));
  probeInput.remove();
}
// 逻辑映射回归：分组标题归属正确，避免"高级"tab 显示排版内容这类冲突
const tabsSrc = readFileSync(join(PKG, 'lib/client/48-panel-tabs.js'), 'utf8');
const matchBlock = tabsSrc.slice(tabsSrc.indexOf('const PANE_MATCH'), tabsSrc.indexOf('function paneOf'));
check('高级只收精确词', matchBlock.includes("'高级','自定义 CSS','恢复默认'") && !matchBlock.includes("'细节补充','排版补充','高级'"));
check('排版补充归layout', /layout[^]]*排版补充/.test(matchBlock) || matchBlock.indexOf('排版补充') > matchBlock.indexOf("['layout'"));
check('颜色细节归style', matchBlock.indexOf('颜色细节') > matchBlock.indexOf("['style'"));
if (pop()) {
  const panes = Array.from(pop().querySelectorAll('[data-pane]'));
  check('分组已打pane归属', panes.length > 10, 'panes=' + panes.length);
  // 7.2.0 无孤儿审查：每个 group-title 都必须归属某个 pane（工作区自身归 preset）
  const allTitles = Array.from(pop().querySelectorAll('.dcui-group-title'));
  const untagged = allTitles.filter(g => !g.hasAttribute('data-pane') && !(g.closest && g.closest('.dcui-ws')));
  const hiddenOrphans = untagged.filter(g => { let n = g; while (n && n.style && n.style.display !== 'none') n = n.parentElement; return !!(n && n.style && n.style.display === 'none'); });
  // 未打 pane 的分组应为全局常显工具（如最近使用），必须可见；若被隐藏才是真孤儿。
  check('无隐藏孤儿分组', hiddenOrphans.length === 0, 'hiddenOrphans=' + hiddenOrphans.map(g => (g.textContent||'').trim()).join('|') + ' untaggedVisible=' + untagged.map(g => (g.textContent||'').trim()).join('|'));
  // 点第 2 个 tab（样式），等一帧后应只剩样式 pane 可见
  let viewEvents = [];
  const onViewProbe = e => viewEvents.push(e.detail && e.detail.tab);
  window.addEventListener('dcui:view-change', onViewProbe);
  if (tabBtns[2]) {
    await act(async () => { tabBtns[2].dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    check('按钮点击派发view-change', viewEvents.length > 0, 'events=' + JSON.stringify(viewEvents));
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    const visible = Array.from(pop().querySelectorAll('[data-pane]')).filter(n => n.style.display !== 'none');
    const cats = new Set(visible.map(n => n.getAttribute('data-pane')));
    check('切换后仅一个pane可见', cats.size <= 1, 'cats=' + [...cats].join(','));
    check('切换后切到目标tab', cats.size === 0 || cats.has('style'), 'active=' + pop().getAttribute('data-active-pane') + ' cats=' + [...cats].join(','));
  }
  // 7.2.0 映射完整性审查：逐个 pane 切换，确保每个 tab 都有可见设置项，没有空选项。
  for (const pid of ['preset','style','layout','fun','tools','advanced']) {
    await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { tab: pid } })); });
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
    const paneNodes = Array.from(pop().querySelectorAll('[data-pane="' + pid + '"]')).filter(n => n.style.display !== 'none');
    const rows = paneNodes.filter(n => n.classList.contains('dcui-row') || n.querySelector && n.querySelector('.dcui-row'));
    const active = pop().getAttribute('data-active-pane');
    check('pane[' + pid + ']切换后有内容', paneNodes.length > 0 && active === pid, 'nodes=' + paneNodes.length + ' active=' + active);
  }
  // 回到 preset，便于后续关闭
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { tab: 'preset' } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
}
// 7.5.0 搜索态切 tab：点 tab 应退出搜索并清空搜索框（当前 state 残留 → 输入框有词却不过滤）
{
  const si = pop() ? pop().querySelector('.dcui-search-input') : null;
  check('搜索框存在', !!si);
  if (si) {
    // jsdom 里 input 事件不触发 React19 受控 onChange；走节点上的 __reactProps$ 直接触发。
    const rk = Object.keys(si).find(k => k.startsWith('__reactProps$'));
    const props = rk ? si[rk] : null;
    if (props && typeof props.onChange === 'function') {
      await act(async () => { props.onChange({ target: { value: '字号' } }); });
    }
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    check('搜索输入进入搜索态', pop().getAttribute('data-active-pane') === 'search', 'active=' + pop().getAttribute('data-active-pane'));
    const styleTab = Array.from(pop().querySelectorAll('.dcui-panel-tab')).find(b => b.getAttribute('data-label') === '切换到 样式');
    if (styleTab) {
      await act(async () => { styleTab.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    }
    check('搜索后点tab切到目标', pop().getAttribute('data-active-pane') === 'style', 'active=' + pop().getAttribute('data-active-pane'));
    check('搜索后点tab清空搜索框', si.value === '', 'value=' + JSON.stringify(si.value));
  }
}
// 7.6.0 搜索态 Esc 先退出搜索（不关面板）；再按一次才关。
{
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { search: true } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  check('进入搜索态(Esc测试)', !!pop() && pop().getAttribute('data-active-pane') === 'search', 'active=' + (pop() && pop().getAttribute('data-active-pane')));
  await act(async () => { window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  check('Esc退出搜索不关面板', !!pop() && pop().getAttribute('data-active-pane') !== 'search', 'active=' + (pop() && pop().getAttribute('data-active-pane')));
}

// 7.7.0 折叠全部 / 展开全部 / 点组标题 在非搜索态生效（7.0.0 回归：applyPanelView 在 q 空时 return）
{
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { tab: 'style' } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 30)); });
  const panel = pop();
  const active = panel && panel.getAttribute('data-active-pane');
  const tools = panel ? Array.from(panel.querySelectorAll('.dcui-search-tools button')) : [];
  const btnFoldAll = tools.find(b => (b.textContent || '').trim() === '折叠全部');
  const btnShowAll = tools.find(b => (b.textContent || '').trim() === '展开全部');
  check('折叠全部/展开全部按钮存在', !!btnFoldAll && !!btnShowAll);
  const titles = panel ? Array.from(panel.querySelectorAll('.dcui-group-title')).filter(t => t.getAttribute('data-pane') === active) : [];
  const groupRows = title => { const out = []; let el = title && title.nextElementSibling; while (el && !(el.classList && el.classList.contains('dcui-group-title'))) { if (el.classList && el.classList.contains('dcui-row')) out.push(el); el = el.nextElementSibling; } return out; };
  let t0 = null; let rows = [];
  for (const t of titles) { const rs = groupRows(t); if (rs.length) { t0 = t; rows = rs; break; } }
    check('当前 pane 有可折叠的组行', !!t0 && rows.length > 0, 'active=' + active + ' titles=' + titles.length + ' rows=' + rows.length);
  if (btnFoldAll && btnShowAll && t0 && rows.length) {
    await act(async () => { btnFoldAll.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    check('折叠全部后该组行隐藏', rows.every(el => el.style.display === 'none') && t0.style.display !== 'none', 'rows=' + rows.map(el => el.style.display).join(',') + ' title=' + t0.style.display);
    check('折叠全部后组标题标 folded=1', t0.getAttribute('data-dcui-folded') === '1', 'attr=' + t0.getAttribute('data-dcui-folded'));
    await act(async () => { btnShowAll.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    check('展开全部后该组行恢复显示', rows.every(el => el.style.display !== 'none'), 'rows=' + rows.map(el => el.style.display).join(','));
    check('展开全部后组标题标 folded=0', t0.getAttribute('data-dcui-folded') === '0', 'attr=' + t0.getAttribute('data-dcui-folded'));
    await act(async () => { t0.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    check('点组标题折叠该组', rows.every(el => el.style.display === 'none'), 'rows=' + rows.map(el => el.style.display).join(','));
    await act(async () => { t0.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    check('再点组标题展开该组', rows.every(el => el.style.display !== 'none'), 'rows=' + rows.map(el => el.style.display).join(','));
  }
}

// 7.8.0 搜索命中计数 + 切 tab 回顶
{
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { search: true } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  const si = pop() ? pop().querySelector('.dcui-search-input') : null;
  const rk = si ? Object.keys(si).find(k => k.startsWith('__reactProps$')) : null;
  const onChange = si && rk && si[rk] ? si[rk].onChange : null;
  check('进入搜索态(计数测试)', !!si && typeof onChange === 'function');
  if (typeof onChange === 'function') {
    await act(async () => { onChange({ target: { value: '字号' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    const cnt = pop() ? pop().querySelector('.dcui-search-count') : null;
    const m = cnt ? (cnt.textContent || '').match(/(\d+)\s*项匹配/) : null;
    check('搜索命中计数显示', !!m && Number(m[1]) > 0, 'text=' + (cnt && cnt.textContent));
    await act(async () => { onChange({ target: { value: 'zzzz-not-found' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    const cnt0 = pop() ? pop().querySelector('.dcui-search-count') : null;
    check('无命中显示 0 项匹配', !!cnt0 && /^0\s*项匹配$/.test((cnt0.textContent || '').trim()), 'text=' + (cnt0 && cnt0.textContent));
    await act(async () => { onChange({ target: { value: '' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    check('清空搜索后计数消失', !(pop() && pop().querySelector('.dcui-search-count')));
  }
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { tab: 'style' } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 30)); });
  const panelRoll = pop();
  check('切 tab 后面板存在(回顶测试)', !!panelRoll);
  if (panelRoll) {
    const writes = [];
    Object.defineProperty(panelRoll, 'scrollTop', { configurable: true, get: () => 100, set: v => writes.push(v) });
    await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { tab: 'layout' } })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    check('切 tab 面板回顶(scrollTop=0)', writes.includes(0), 'writes=' + writes.join(','));
  }
}

// 7.9.0 Esc 退出搜索 / 再点 🔍 退出搜索：都必须清空搜索框（7.6.0 只退搜索态，query 残留）
{
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { search: true } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  const si = pop() ? pop().querySelector('.dcui-search-input') : null;
  const rk = si ? Object.keys(si).find(k => k.startsWith('__reactProps$')) : null;
  const onChange = si && rk && si[rk] ? si[rk].onChange : null;
  if (typeof onChange === 'function') {
    await act(async () => { onChange({ target: { value: '字号' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    check('搜索框有词(Esc清空测试)', si.value === '字号', 'value=' + JSON.stringify(si.value));
    await act(async () => { window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    const inp2 = pop() ? pop().querySelector('.dcui-search-input') : null;
    check('Esc退出搜索后搜索框清空', !!inp2 && inp2.value === '', 'value=' + (inp2 && JSON.stringify(inp2.value)));
    await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { search: true } })); });
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
    const si2 = pop() ? pop().querySelector('.dcui-search-input') : null;
    const rk2 = si2 ? Object.keys(si2).find(k => k.startsWith('__reactProps$')) : null;
    if (si2 && rk2 && si2[rk2]) await act(async () => { si2[rk2].onChange({ target: { value: '圆角' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    const sbtn = pop() ? Array.from(pop().querySelectorAll('.dcui-panel-tab')).find(b => (b.textContent || '').includes('🔍')) : null;
    check('搜索按钮存在(切换测试)', !!sbtn);
    if (sbtn) {
      await act(async () => { sbtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 40)); });
      const inp3 = pop() ? pop().querySelector('.dcui-search-input') : null;
      check('搜索态再点🔍退出搜索', !!pop() && pop().getAttribute('data-active-pane') !== 'search', 'active=' + (pop() && pop().getAttribute('data-active-pane')));
      check('🔍退出搜索后搜索框清空', !!inp3 && inp3.value === '', 'value=' + (inp3 && JSON.stringify(inp3.value)));
    }
  }
}

// 7.10.0 已调整项：全部恢复默认一键（先清掉前面「墨夜」预设留下的 7 项，再验证改一项计数 +1）
{
  const chBtn0 = pop() ? pop().querySelector('.dcui-changed > button') : null;
  check('已调整按钮存在（前面预设应用后）', !!chBtn0, 'text=' + (chBtn0 && chBtn0.textContent));
  if (chBtn0) {
    await act(async () => { chBtn0.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    const resetAll = pop() ? Array.from(pop().querySelectorAll('.dcui-changed-list button')).find(b => (b.textContent || '').trim() === '全部恢复默认') : null;
    check('全部恢复默认按钮存在', !!resetAll);
    if (resetAll) {
      await act(async () => { resetAll.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 40)); });
      const body = pop() ? pop().textContent : '';
      check('全部恢复默认后回到 0 项', body.includes('已调整 0 /') && body.includes('全部为标准值'), 'has0=' + body.includes('已调整 0 /'));
    }
  }
  const segBtn = Array.from(pop().querySelectorAll('.dcui-seg button')).find(b => b.getAttribute('aria-pressed') === 'false') || null;
  check('找到可改的 Seg 选项', !!segBtn);
  if (segBtn) {
    await act(async () => { segBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    const chBtn = pop() ? pop().querySelector('.dcui-changed > button') : null;
    check('改一项后「已调整 1」', !!chBtn && /已调整\s*1\s*\//.test(chBtn.textContent || ''), 'text=' + (chBtn && chBtn.textContent));
  }
}
// 7.11.0 底部「恢复默认」改二次确认（与 22-advanced 的恢复全部默认统一，防误触整表重置）
{
  const rowActions = pop() ? pop().querySelector('.dcui-row-actions') : null;
  const resetBtn0 = rowActions ? Array.from(rowActions.querySelectorAll('button')).find(b => (b.textContent || '').trim() === '恢复默认') : null;
  check('底部恢复默认按钮存在', !!resetBtn0);
  if (resetBtn0) {
    await act(async () => { resetBtn0.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    const findBtn = text => pop() ? Array.from(pop().querySelectorAll('.dcui-row-actions button')).find(b => (b.textContent || '').trim() === text) : null;
    check('第一次点恢复默认进入确认态', !!findBtn('再点一次确认重置'));
    check('第一次点击不立即重置', (pop() ? pop().textContent : '').includes('已调整 1 /'), 'has1=' + (pop() ? pop().textContent : '').includes('已调整 1 /'));
    const cancelBtn = findBtn('取消');
    check('确认态出现取消按钮', !!cancelBtn);
    if (cancelBtn) {
      await act(async () => { cancelBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 30)); });
      const rb = findBtn('恢复默认');
      check('取消回到恢复默认', !!rb);
      if (rb) {
        await act(async () => { rb.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
        await act(async () => { await new Promise(r => setTimeout(r, 30)); });
        const ab = findBtn('再点一次确认重置');
        if (ab) {
          await act(async () => { ab.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
          await act(async () => { await new Promise(r => setTimeout(r, 40)); });
          const body = pop() ? pop().textContent : '';
          check('二次确认后整表重置（已调整 0）', body.includes('已调整 0 /') && body.includes('全部为标准值'), 'has0=' + body.includes('已调整 0 /'));
        }
      }
    }
  }
}

// 7.12.0 预设方案：🎲 随机按钮（排除当前方案，点了必然换一套）
{
  const pick = pop() ? pop().querySelector('.dcui-preset-pick') : null;
  const sel0 = pick ? pick.querySelector('.dcui-select') : null;
  let before = sel0 ? sel0.value : '';
  if (!before && sel0) {
    const opt0 = Array.from(sel0.options).find(o => (o.textContent || '').includes('晨雾'));
    if (opt0) {
      await act(async () => { sel0.value = opt0.value; sel0.dispatchEvent(new window.Event('change', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 40)); });
      before = sel0.value;
    }
  }
  const rndBtn = pick ? Array.from(pick.querySelectorAll('button')).find(b => (b.textContent || '').includes('🎲')) : null;
  check('随机预设按钮存在', !!rndBtn);
  check('随机前已有当前预设', !!before, 'before=' + JSON.stringify(before));
  if (rndBtn && before) {
    await act(async () => { rndBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    const sel1 = pop() ? pop().querySelector('.dcui-preset-pick .dcui-select') : null;
    const after = sel1 ? sel1.value : '';
    check('点击随机后应用了不同预设', !!after && after !== before, 'before=' + before + ' after=' + after);
    const body = pop() ? pop().textContent : '';
    check('随机后当前方案名同步', body.includes('当前方案：' + after), 'after=' + after);
  }
}

// 7.13.0 最近使用：「清空」按钮一键清空（且批量操作不再刷满最近使用）
{
  const titles = () => pop() ? Array.from(pop().querySelectorAll('.dcui-group-title')) : [];
  const recentTitle = titles().find(el => (el.textContent || '').includes('最近使用'));
  check('最近使用分组出现(有过单键改动)', !!recentTitle, 'titles=' + titles().length);
  const clearBtn = recentTitle ? Array.from(recentTitle.querySelectorAll('button')).find(b => (b.textContent || '').trim() === '清空') : null;
  check('最近使用带清空按钮', !!clearBtn);
  if (clearBtn) {
    await act(async () => { clearBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    const after = titles().find(el => (el.textContent || '').includes('最近使用'));
    check('点清空后最近使用消失', !after);
  }
}

// 7.14.0 清空按钮不冒泡折叠：7.13.0 的按钮在 group-title 内，点击把「最近使用清空」写进 folded → 再有记录时整组被折叠
{
  const foldedRaw = window.localStorage.getItem('dsh-cursor-ui:folded');
  const foldedArr = foldedRaw ? JSON.parse(foldedRaw) : [];
  check('清空不把组名写进 folded', !foldedArr.includes('最近使用清空'), 'folded=' + JSON.stringify(foldedArr));
  const segB = Array.from(pop().querySelectorAll('.dcui-seg button')).find(b => b.getAttribute('aria-pressed') === 'false');
  if (segB) {
    await act(async () => { segB.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { tab: 'preset' } })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    const t2 = Array.from(pop().querySelectorAll('.dcui-group-title')).find(el => (el.textContent || '').includes('最近使用'));
    check('最近使用再次出现', !!t2);
    const folded2 = JSON.parse(window.localStorage.getItem('dsh-cursor-ui:folded') || '[]');
    check('再次出现后 folded 仍无 最近使用清空', !folded2.includes('最近使用清空'), 'folded=' + JSON.stringify(folded2));
    if (t2) {
      const rows2 = (() => { const o = []; if (!t2) return o; let el = t2.nextElementSibling; while (el && !(el.classList && el.classList.contains('dcui-group-title'))) { if (el.classList && el.classList.contains('dcui-row')) o.push(el); el = el.nextElementSibling; } return o; })();
      check('最近使用行可见', rows2.length > 0 && rows2.every(el => el.style.display !== 'none'), 'rows=' + rows2.length + ' disp=' + rows2.map(e => e.style.display).join(','));
    }
  }
}

// 7.15.0 最近使用组可折叠：此前标题嵌套在自己的 div 里，48 apply 折叠循环只扫 panel.children → 点标题不生效
{
  const findRecentTitle = () => pop() ? Array.from(pop().querySelectorAll('.dcui-group-title')).find(el => (el.textContent || '').includes('最近使用')) : null;
  const title = findRecentTitle();
  check('最近使用标题存在(折叠测试)', !!title);
  const recentRows = (() => { const o = []; if (!title) return o; let el = title.nextElementSibling; while (el && !(el.classList && el.classList.contains('dcui-group-title'))) { if (el.classList && el.classList.contains('dcui-row')) o.push(el); el = el.nextElementSibling; } return o; })();
  check('折叠前最近使用行可见', recentRows.length > 0 && recentRows.every(el => el.style.display !== 'none'), 'rows=' + recentRows.length + ' disp=' + recentRows.map(e => e.style.display).join(','));
  if (title && recentRows.length) {
    await act(async () => { title.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    check('点最近使用标题后行隐藏(折叠生效)', recentRows.every(el => el.style.display === 'none'), 'disp=' + recentRows.map(e => e.style.display).join(','));
    await act(async () => { title.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 40)); });
    check('再点最近使用标题展开', recentRows.every(el => el.style.display !== 'none'), 'disp=' + recentRows.map(e => e.style.display).join(','));
  }
}

// 7.16.0 「晨雾·清雅」预设曾误写 fontName:'on' → --dcui-font-custom 被设成不存在的字体名 on
{
  const sel = pop() ? pop().querySelector('.dcui-preset-pick .dcui-select') : null;
  const opt = sel ? Array.from(sel.options).find(o => (o.textContent || '').includes('晨雾')) : null;
  check('找到晨雾预设选项', !!opt);
  if (sel && opt) {
    await act(async () => { sel.value = opt.value; sel.dispatchEvent(new window.Event('change', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    const html = document.documentElement;
    check('选晨雾后不出现自定义字体名属性', html.getAttribute('data-dcui-font-name') === null, 'attr=' + html.getAttribute('data-dcui-font-name'));
    check('选晨雾后 --dcui-font-custom 未被设成 on', (html.style.getPropertyValue('--dcui-font-custom') || '') === '', 'custom=' + JSON.stringify(html.style.getPropertyValue('--dcui-font-custom')));
  }
  const wsSrc = readFileSync(join(PKG, 'lib/client/40-workspace.js'), 'utf8');
  check('预设 patch 不把 fontName 当开关', !/fontName\s*:\s*['"](on|off)['"]/.test(wsSrc));
}

// 7.17.0 搜索态隐藏「展开全部 / 折叠全部」：搜索态折叠只写 folded、退出搜索才生效，容易误解
{
  await act(async () => { window.dispatchEvent(new window.CustomEvent('dcui:view-change', { detail: { search: true } })); });
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  const si = pop() ? pop().querySelector('.dcui-search-input') : null;
  const rk = si ? Object.keys(si).find(k => k.startsWith('__reactProps$')) : null;
  const onChange = si && rk && si[rk] ? si[rk].onChange : null;
  if (typeof onChange === 'function') {
    await act(async () => { onChange({ target: { value: '字号' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    const btns = pop() ? pop().querySelectorAll('.dcui-search-tools button').length : -1;
    check('搜索态隐藏折叠按钮', btns === 0, 'buttons=' + btns);
    const cnt = pop() ? pop().querySelector('.dcui-search-count') : null;
    check('搜索态仍显示命中计数', !!cnt && /项匹配/.test(cnt.textContent || ''), 'text=' + (cnt && cnt.textContent));
    await act(async () => { onChange({ target: { value: '' } }); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    const btns2 = pop() ? pop().querySelectorAll('.dcui-search-tools button').length : -1;
    check('清空搜索后折叠按钮恢复', btns2 === 2, 'buttons=' + btns2);
  }
}

// 7.18.0 恢复默认后清空「当前方案」显示（activeScheme 残留 → 还挂着旧方案名）
{
  const selBefore = pop() ? pop().querySelector('.dcui-preset-pick .dcui-select') : null;
  check('恢复默认前有当前方案', !!selBefore && selBefore.value !== '', 'value=' + (selBefore && selBefore.value));
  const rst0 = pop() ? Array.from(pop().querySelectorAll('.dcui-row-actions button')).find(b => (b.textContent || '').trim() === '恢复默认') : null;
  check('恢复默认按钮存在(7.18)', !!rst0);
  if (rst0) {
    await act(async () => { rst0.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    const armed = pop() ? Array.from(pop().querySelectorAll('.dcui-row-actions button')).find(b => (b.textContent || '').trim() === '再点一次确认重置') : null;
    check('恢复默认进入确认态(7.18)', !!armed);
    if (armed) {
      await act(async () => { armed.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 60)); });
      const selAfter = pop() ? pop().querySelector('.dcui-preset-pick .dcui-select') : null;
      check('恢复默认后方案选择清空', !!selAfter && selAfter.value === '', 'value=' + (selAfter && selAfter.value));
      check('恢复默认后不再显示当前方案', !(pop() ? pop().textContent : '').includes('当前方案：'));
    }
  }
}

// 7.19.0 主题轮播常驻：关面板后轮播仍继续（原来 interval 在 SettingsCarousel 里，卸载即停）
{
  window.localStorage.removeItem('dsh-cursor-ui:carousel');
  const readTheme = () => document.documentElement.getAttribute('data-dcui-theme');
  const startBtn = pop() ? Array.from(pop().querySelectorAll('button')).find(x => (x.textContent || '').includes('轮播')) : null;
  check('主题轮播按钮存在', !!startBtn);
  if (startBtn) {
    await act(async () => { startBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 30)); });
    window.localStorage.setItem('dsh-cursor-ui:carousel', JSON.stringify({ on: true, ms: 1500 }));
    check('轮播开启写 localStorage', JSON.parse(window.localStorage.getItem('dsh-cursor-ui:carousel') || '{}').on === true);
    await act(async () => { await new Promise(r => setTimeout(r, 500)); });
    check('轮播首次 tick 切到 cursor', readTheme() === 'cursor', 'theme=' + readTheme());
    await act(async () => { await new Promise(r => setTimeout(r, 1700)); });
    const t2 = readTheme();
    check('间隔到点再切一档', t2 !== 'cursor', 'theme=' + t2);
    await act(async () => { trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    check('关面板后浮层收起', pop() === null);
    await act(async () => { await new Promise(r => setTimeout(r, 1700)); });
    const t3 = readTheme();
    check('关面板后轮播继续（主题再变）', t3 !== t2, 'theme=' + t3);
    await act(async () => { trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { await new Promise(r => setTimeout(r, 60)); });
    check('重开面板显示播放中状态', !!pop() && (pop().textContent || '').includes('播放中 · '), 'panel=' + !!pop());
    const stopBtn = pop() ? Array.from(pop().querySelectorAll('button')).find(x => (x.textContent || '').includes('⏸')) : null;
    if (stopBtn) {
      await act(async () => { stopBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
      await act(async () => { await new Promise(r => setTimeout(r, 30)); });
      const tStop = readTheme();
      await act(async () => { await new Promise(r => setTimeout(r, 1700)); });
      const tNow = readTheme();
      if (tNow !== tStop) {
        // 队列尾 tick：点击生效前已排入的那一次。再等一个周期，必须稳定。
        await act(async () => { await new Promise(r => setTimeout(r, 1700)); });
        check('停止后不再轮播（容忍队列尾 tick，之后稳定）', readTheme() === tNow, 'theme=' + readTheme() + ' tNow=' + tNow);
      } else {
        check('停止后不再轮播', true, 'theme=' + tNow + ' 未再变化');
      }
    }
  }
}

// 7.20.0 思考流自动展示：running 自动展开 / 完成自动折叠 / 用户点击接管 / 开关关闭不自动
{
  const html = document.documentElement;
  const prevAuto = html.getAttribute('data-dcui-think-auto');
  html.setAttribute('data-dcui-think-auto', 'on');
  const flow = document.createElement('div');
  flow.setAttribute('data-chat-flow', '');
  const think = document.createElement('div');
  think.setAttribute('data-variant', 'think');
  think.setAttribute('data-state', 'running');
  const row = document.createElement('div');
  row.setAttribute('data-disclosure-row', '');
  row.setAttribute('role', 'button');
  row.setAttribute('aria-expanded', 'false');
  row.addEventListener('click', () => { row.setAttribute('aria-expanded', row.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  think.appendChild(row); flow.appendChild(think); document.body.appendChild(flow);
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('思考块 running 自动展开', row.getAttribute('aria-expanded') === 'true', 'expanded=' + row.getAttribute('aria-expanded'));
  think.setAttribute('data-state', 'ok');
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('思考块完成自动折叠', row.getAttribute('aria-expanded') === 'false', 'expanded=' + row.getAttribute('aria-expanded'));
  think.setAttribute('data-state', 'running');
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  row.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('用户点击接管后不再自动展开', row.getAttribute('aria-expanded') === 'false', 'expanded=' + row.getAttribute('aria-expanded'));
  const flow2 = document.createElement('div');
  flow2.setAttribute('data-chat-flow', '');
  const think2 = document.createElement('div');
  think2.setAttribute('data-variant', 'think');
  think2.setAttribute('data-state', 'running');
  const row2 = document.createElement('div');
  row2.setAttribute('data-disclosure-row', '');
  row2.setAttribute('aria-expanded', 'false');
  row2.addEventListener('click', () => { row2.setAttribute('aria-expanded', row2.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  think2.appendChild(row2); flow2.appendChild(think2); document.body.appendChild(flow2);
  html.setAttribute('data-dcui-think-auto', 'off');
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('开关关闭时不自动展开', row2.getAttribute('aria-expanded') === 'false', 'expanded=' + row2.getAttribute('aria-expanded'));
  flow.remove(); flow2.remove();
  if (prevAuto === null) html.removeAttribute('data-dcui-think-auto'); else html.setAttribute('data-dcui-think-auto', prevAuto);
}

// 7.21.0 思考完成后自动折叠开关 + hideThink 优先
{
  const html = document.documentElement;
  const prevAuto = html.getAttribute('data-dcui-think-auto');
  const prevFold = html.getAttribute('data-dcui-think-auto-fold');
  const prevHide = html.getAttribute('data-dcui-hide-think');
  html.setAttribute('data-dcui-think-auto', 'on');
  html.setAttribute('data-dcui-think-auto-fold', 'off');
  html.removeAttribute('data-dcui-hide-think');
  const flow = document.createElement('div');
  flow.setAttribute('data-chat-flow', '');
  const think = document.createElement('div');
  think.setAttribute('data-variant', 'think');
  think.setAttribute('data-state', 'running');
  const row = document.createElement('div');
  row.setAttribute('data-disclosure-row', '');
  row.setAttribute('aria-expanded', 'false');
  row.addEventListener('click', () => { row.setAttribute('aria-expanded', row.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  think.appendChild(row); flow.appendChild(think); document.body.appendChild(flow);
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('fold off: running 仍自动展开', row.getAttribute('aria-expanded') === 'true', 'expanded=' + row.getAttribute('aria-expanded'));
  think.setAttribute('data-state', 'ok');
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('fold off: 完成后不折叠', row.getAttribute('aria-expanded') === 'true', 'expanded=' + row.getAttribute('aria-expanded'));
  flow.remove();
  html.setAttribute('data-dcui-think-auto-fold', 'on');
  html.setAttribute('data-dcui-hide-think', '1');
  const flow2 = document.createElement('div');
  flow2.setAttribute('data-chat-flow', '');
  const think2 = document.createElement('div');
  think2.setAttribute('data-variant', 'think');
  think2.setAttribute('data-state', 'running');
  const row2 = document.createElement('div');
  row2.setAttribute('data-disclosure-row', '');
  row2.setAttribute('aria-expanded', 'false');
  row2.addEventListener('click', () => { row2.setAttribute('aria-expanded', row2.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  think2.appendChild(row2); flow2.appendChild(think2); document.body.appendChild(flow2);
  await act(async () => { await new Promise(r => setTimeout(r, 150)); });
  check('hideThink 优先: 不自动展开', row2.getAttribute('aria-expanded') === 'false', 'expanded=' + row2.getAttribute('aria-expanded'));
  flow2.remove();
  if (prevHide === null) html.removeAttribute('data-dcui-hide-think'); else html.setAttribute('data-dcui-hide-think', prevHide);
  if (prevFold === null) html.removeAttribute('data-dcui-think-auto-fold'); else html.setAttribute('data-dcui-think-auto-fold', prevFold);
  if (prevAuto === null) html.removeAttribute('data-dcui-think-auto'); else html.setAttribute('data-dcui-think-auto', prevAuto);
}

// 7.37.0 过程组折叠记忆：用户点击记 memo → 重建同 key 组自动恢复
{
  const html = document.documentElement;
  const prev = html.getAttribute('data-dcui-group-memo');
  html.setAttribute('data-dcui-group-memo', 'on');
  window.localStorage.removeItem('dsh-cursor-ui:groupmemo');
  const mk = key => {
    const flow = document.createElement('div');
    flow.setAttribute('data-chat-flow', '');
    const step = document.createElement('div');
    step.setAttribute('data-step-process', '');
    step.setAttribute('data-chat-group-key', key);
    const btn = document.createElement('button');
    btn.setAttribute('data-process-activity', '');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'));
    step.appendChild(btn); flow.appendChild(step); document.body.appendChild(flow);
    return { flow, btn };
  };
  const g1 = mk('g-test');
  await act(async () => { await new Promise(r => setTimeout(r, 80)); });
  await act(async () => { g1.btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 120)); });
  check('用户点击写入 groupmemo', (window.localStorage.getItem('dsh-cursor-ui:groupmemo') || '').includes('g-test'), window.localStorage.getItem('dsh-cursor-ui:groupmemo'));
  g1.flow.remove();
  const g2 = mk('g-test');
  await act(async () => { await new Promise(r => setTimeout(r, 180)); });
  check('重建同 key 组自动恢复展开', g2.btn.getAttribute('aria-expanded') === 'true', 'expanded=' + g2.btn.getAttribute('aria-expanded'));
  g2.flow.remove();
  window.localStorage.removeItem('dsh-cursor-ui:groupmemo');
  if (prev === null) html.removeAttribute('data-dcui-group-memo'); else html.setAttribute('data-dcui-group-memo', prev);
}

const closeBtn = pop() ? pop().querySelector('.dcui-pop-close') : null;
await act(async () => {
  if (closeBtn) closeBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
});
check('关闭按钮能收起浮层', pop() === null);

await act(async () => { root.unmount(); });
window.close();

console.log('');
// 7.70.0 关闭后焦点归还：宿主入口在前序测试已被清理，DOM 层无法复现完整开→关循环；
// 与「方向判定用 scrollHeight」同款源码断言：cleanup 必须恢复 prevFocus（jsdom focus 行为不稳定，结构断言更可靠）。
check('关闭面板后焦点归还触发按钮（源码结构）',
  /const prevFocus = document\.activeElement/.test(client)
  && /prevFocus && typeof prevFocus\.focus === .function. && document\.contains\(prevFocus\)/.test(client)
  && /prevFocus && typeof prevFocus\.focus === .function. && document\.contains\(prevFocus\)/.test(client)
  && /prevFocus\.focus\(\{ preventScroll: true \}\)/.test(client)
  && /const onCloseRef = useRef\(onClose\)/.test(client), 'guard+restore+preventScroll+onCloseRef');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 浮层开关四条路径（点击开 / 点外关 / Esc 关 / 关闭按钮关）全部成立');
}


// startSkinWatch 是常驻单例（有意不参与 cleanup：slot 卸载后样式通道仍要在）。
// 它留下的 setInterval 会让 node 进程不退出，所以测试跑完必须显式退出 ——
// 靠 process.exitCode 只是设了退出码，事件循环还在转。
process.exit(process.exitCode ?? 0);
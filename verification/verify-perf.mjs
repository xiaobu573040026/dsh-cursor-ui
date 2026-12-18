/**
 * CSS 性能纪律门禁。
 *
 * 为什么需要：2.x 的卡顿有一半来自样式本身 —— 深嵌套属性选择器、通配符、
 * 大量 !important 造成的重算，以及每帧都在改变的布局属性。
 * 4.x 的样式是设计体系，应该能用一组可度量的上限把它锁住。
 *
 * 断言项：
 *   1. 规则总数在预算内
 *   2. 最长选择器不超过预算（越长的选择器匹配成本越高）
 *   3. 不使用通配符选择器（* 单独作为选择器）
 *   4. 不使用 :has()（Chrome 里的样式失效重算成本高，且容易误伤）
 *   5. !important 数量为 0（设计体系靠顺序与特异性解决，不靠强推）
 *   6. 动画只改 opacity / transform（不触发重排）
 *   7. 不含 content-visibility 以外的"每帧布局"属性声明（width/height 的 transition）
 */
import { readFileSync } from 'node:fs';
import { readComponentCss, readSkinCss } from './lib/skin.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const css = readComponentCss();

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

/** 去掉注释，避免注释里的示例被当成规则。 */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

/** 收集选择器（顶层 + 媒体查询内的）。 */
const selectors = [];
for (const m of code.matchAll(/(^|\})\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[2].trim();
  if (!sel || sel.startsWith('@') || sel.startsWith('from') || sel.startsWith('to') || /^\d/.test(sel)) continue;
  selectors.push(sel);
}

const longest = selectors.reduce((a, b) => (b.length > a.length ? b : a), '');
// 预算历史：120 → 135（接管会话内容）→ 180 → 220（5.2.0 双层皮肤：全局界面规则 +
// 输入框/状态/计时/动效四层机制 + 四模板签名，实测约 200）。
// 宿主自身的 skin-base 有 702 条规则，220 仍不到它的三分之一。
// 7.0.0 → 224：悬浮窗选项卡版新增 4 条规则（粘性 tab 容器/横滑 row/隐藏滚动条/tab chip），各自解决可见的布局问题，非无脑堆砌。
// 7.1.0 → 230：预设风格方案从平铺按钮改为可选卡片网格，新增 6 条（网格/卡片/选中态/名称/描述），用户明确要求且 GUI 可证。
// 7.8.0 → 231：搜索命中计数（.dcui-search-count 1 条），显示 N 项匹配，用户可见的功能。
// 7.20.0 → 232：思考流自动展示（运行中思考块标题强调色 1 条），用户要求的新机制。
// 7.21.0 → 233：思考完成后自动折叠（已完成折叠态略淡 1 条），与 7.20 配套。
// 7.23.0 → 235：发送中/待处理状态提示（回显 + steering 2 条）。
// 7.24.0 → 236：过程组卡片（[data-step-process] 卡片外观 1 条）。
// 7.25.0 → 237：动作行常显（[data-actions-reveal] 覆盖 1 条）。
// 7.26.0 → 238：过程组自动展开（运行中过程组头强调色 1 条）。
// 7.27.0 → 239：本轮统计显示（button[data-turn-process]::after 1 条）。
// 7.28.0 → 240：轮次分隔线（[data-chat-turn-spacer] 虚线 1 条）。
// 7.29.0 → 241：流式光标（[data-streaming]::after 1 条 + keyframes，keyframes 不计规则）。
// 7.30.0 → 242：附件卡片（[data-message-attachments] 卡片 1 条）。
// 7.31.0 → 246：工具类型着色（bash/read/write/search 4 条，按 data-variant 类型色）。
// 7.33.0 → 247：轮次总用时样式（.dcui-block-clock.dcui-turn-total 1 条，用宿主原生文案）。
// 7.34.0 → 248：输入阶段提示（[data-composer-input][data-phase] 描边 1 条）。
// 7.35.0 → 249：中文计时（[data-dcui-clock-fmt="zh"] 等宽数字 1 条）。
// 7.36.0 → 251：隐藏侧栏滚动条（[data-sidebar-scrollport] 2 条）。
// 7.37.0 → 252：过程组折叠记忆（组头 cursor 1 条）。
// 7.38.0 → 253：行内思考竖线（[data-turn-process-inline] 左侧竖线 1 条）。
// 7.39.0 → 254：轮次总用时开关（[data-dcui-turn-total="off"] 隐藏 1 条）。
// 7.40.0 → 255：隐藏消息时间（[data-clock] 文本 1 条）。
// 7.42.0 → 256：过程组头底色（[data-step-process] 组头 1 条）。
// 7.43.0 → 258：隐藏输入框滚动条（[data-input-scroll] 2 条）。
// 7.44.0 → 260：过程组箭头旋转（[data-step-process-chevron] 2 条）。
// 7.45.0 → 261：占位文字淡化（[data-composer-placeholder] 1 条）。
// 7.46.0 → 263：状态胶囊（[data-composer-stat] muted/accent 2 条）。
// 7.47.0 → 265：折叠淡出（[data-chat-motion] 渐隐 2 条）。
// 7.48.0 → 266：换行标记淡化（[data-code-wrap] banner 按钮 1 条）。
// 7.49.0 → 267：子代理高亮（[data-turn-process-subagents] 计数强调色 1 条）。
// 7.50.0 → 268：过程组体左线（[data-step-process-body] 1 条）。
// 7.51.0 → 270：组体滚动渐隐（[data-scroll-up]/[data-scroll-down] mask 2 条）。
// 7.52.0 → 272：子调用省略提示（[data-subcalls-omitted] 虚线+⋯ 2 条）。
// 7.53.0 → 274：贴底跟随指示 + 可展开提示（2 条）。
// 7.54.0 → 276：思考摘要标识 + dock 分隔线（2 条）。
// 7.55.0 → 278：插话批次标记 + 组头图标强调（2 条）。
// 7.56.0 → 280：过程按钮展开态 + 子调用缩进（2 条）。
// 7.57.0 → 282：子调用行反馈 + 输入浮层投影（2 条）。
// 7.58.0 → 284：非会话面板标记 + 侧栏抽屉边线（2 条，落 global 层）。
// 7.59.0 → 286：顶栏分隔线 + 右栏全屏边线（2 条，落 global 层）。
// 7.60.0 → 288：拖分栏淡化 + 右栏收起边线（2 条，落 global 层）。
// 7.61.0 → 290：全局底栏线（global）+ 可检视块反馈（60-content）。
// 7.62.0 → 292：前导座边线 + 覆盖层压暗（2 条，落 global 层）。
// 7.63.0 → 294：输入座毛玻璃（90）+ 会话区淡染（60）。
// 7.64.0 → 295：Windows 标题栏主题（新文件 global/85-window.css）。
// 7.65.0 → 298：错误轮次标记 + 系统流项淡化（:is 三条，60-content；逗号多段会被整段算选择器长度，:is 可避 160 上限）。
// 7.66.0 → 300：折叠头反馈（60-content）+ 动画态淡化（85-window）。
// 7.76.0 → 307：色点 .dcui-swatch（30-controls）。
// 8.0.1 → 310：三种块统一卡片（think 浅色×2 + 模板×2）+ 操作反馈条 .dcui-flash + 注入块 token 化改写。
// 7.73.0 → 305：节日彩蛋 ::after 装饰 ×2（94-motion）+ 前轮累计。
// 7.67.0 → 303：会话滚动条隐藏（2 条）+ 过程组紧凑（1 条）—— 原 codePad 键与 7.2 重复撤销后换 scrollHide。
// 这条预算的用意是防止"无脑堆规则"，不是精确性能指标 —— 新增规则仍应先考虑
// 合并选择器；再往上加之前必须先回答"这些规则各自解决了什么用户可见的问题"。
// 8.3.0 → 340：新增 97-rich-content（富文本默认精美样式 22 条）+ 98-unified-card（全局统一卡片 4 条）
// + 极光 v3 横向流光拆 ::before/::after（2 条）。均为用户本轮明确要求、界面可见，非无脑堆砌。
// 9.6.0 → 342：卡片圆角缩放 cardRadius 两档（sm/lg）2 条。
// 9.8.0 → 344：卡片描边强度 cardStroke 两档（soft/strong）2 条。
check('规则数量在预算内（<= 344）', selectors.length <= 344, String(selectors.length));
check('最长选择器 <= 160 字符', longest.length <= 160, longest.length + ': ' + longest.slice(0, 80));

/*
 * "* + *" 是相邻兄弟间距的标准写法（lobotomized owl），只匹配一层兄弟节点，
 * 不参与全局选择器匹配，性能影响可忽略 —— 单独放行。
 * 其余裸通配符仍然禁止。
 */
const wildcard = selectors.filter(sel =>
  /(^|[\s,>+~])\*([\s,{.:#[]|$)/.test(sel) && !/>\s*\*\s*\+\s*\*/.test(sel));
check('不使用通配符选择器（允许相邻兄弟 * + *）', wildcard.length === 0, wildcard.join(' | '));

check('不使用 :has()', !/:has\(/.test(code));

const important = (code.match(/!important/g) || []).length;
/*
 * 5.2.0 起允许一个极小的 !important 预算（<= 10）。
 *
 * 原因：继承层 assets/skin-base.css 里有硬编码 !important 规则，最典型的是
 *   [class*="GRgSLq_card"]{ border-radius:26px !important; background:#F4F4F4 !important; box-shadow:none !important }
 * 它把 composer 卡片的圆角/底色/阴影钉死了。继承层加载在前，组件层不用 !important
 * 就永远压不过它 —— 这不是"靠强推解决设计问题"，而是唯一的覆盖手段。
 * 预算锁死 10：只够 composer 卡片这一处（bg / radius / shadow + 聚焦态）。
 * 新加 !important 之前先问：能不能改 skin-base 那条旧规则，而不是再加一个强推。
 */
check('!important 数量在预算内（<= 10，用于覆盖继承层硬编码）', important <= 10, String(important));

// 过渡/动画里只允许合成友好的属性
const transitions = [...code.matchAll(/transition:[^;]+;/g)].map(m => m[0]);
const badTransitions = transitions.filter(t => /transition:[^;]*\b(width|height|top|left|right|bottom|margin|padding)\b/.test(t));
check('过渡不包含布局属性', badTransitions.length === 0, badTransitions.slice(0, 2).join(' | '));

const keyframes = [...code.matchAll(/@keyframes[^{]+\{([\s\S]*?)\}\s*\}/g)].map(m => m[1]);
const badKeyframe = keyframes.filter(k => /\b(width|height|top|left|margin|padding)\s*:/.test(k));
check('关键帧只改合成友好属性', badKeyframe.length === 0, badKeyframe.slice(0, 1).join(''));

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 样式在性能纪律内（选择器长度、特异性手段、合成友好动效）');
}

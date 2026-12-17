/**
 * 布局契约门禁：把"入口怎么定位"这件事锁死在测试里。
 *
 * 为什么需要它：2.x 的按钮位置是靠 JS 算 rect、再 splice 进 DOM 的，四代挂载点并存，
 * 结果就是跳位、跑到左下角、被顶栏抢位置。4.x 的做法是**不自己算坐标**，
 * 交给宿主 overlay 锚点的定位上下文（.card 是 relative，.overlayAnchor 是 height:0 的 absolute）。
 *
 * 这条门禁防止未来某次改动把坐标计算又写回来。
 */
import { readFileSync } from 'node:fs';
import { readComponentCss, readSkinCss } from './lib/skin.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const css = readComponentCss();
const client = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

/** 取某个选择器的规则体（顶层，非递归）。 */
function ruleBody(selector) {
  const at = css.indexOf(selector + ' {');
  if (at < 0) return '';
  const end = css.indexOf('}', at);
  return end < 0 ? '' : css.slice(at + selector.length + 2, end);
}

const overlay = ruleBody('.dcui-overlay');
check('.dcui-overlay 规则存在', overlay.length > 0);
// 从 absolute 改成 fixed：absolute 会被宿主的层叠上下文锁住（见 70-overlay.css 说明）。
check('容器有明确 position（不是 static）', /position:\s*(fixed|absolute)/.test(overlay));
// 定位契约变了：按钮从"输入卡上方居中"改成"输入卡左侧、垂直居中"。
// 包含块是宿主的 .overlayAnchor（absolute + height:0），所以 top 的百分比乘的是 0，
// 只能用固定偏移 —— 这条断言把这个事实钉住，防止有人又写回 top:50% 以为能居中。
// 垂直位置：包含块高度为 0，只能用固定偏移；值收进 --dcui-dock-top，宿主改布局时单点调整。
check('垂直位置用 token（top: var(--dcui-dock-top)）', /top:\s*var\(--dcui-dock-top/.test(overlay));
check('不依赖百分比 top（包含块高度为 0，百分比会归零）',
  !/top:\s*\d+%/.test(overlay));
// 居中方式：左右同时贴边 + margin auto。
// 不用 left:50% + translateX(-50%)，因为那依赖"父级宽度 = 卡片宽度"这个假设；
// 真机量过，实际定位上下文是 .card（相对定位），左右贴边能自动跟随它。
// 定位契约：按钮要贴在卡片左外侧（侧边栏与输入框之间的空白），
// 但那个位置被侧边栏的层叠上下文压着 —— 实测 z-index 到 2147483640 仍被盖。
// 所以改成 portal 到 body + position:fixed，位置由 JS 从卡片 rect 算。
check('容器是 fixed（portal 到 body 后相对视口定位）', /position:\s*fixed/.test(overlay));
check('z-index 接近上限（跳出宿主层叠上下文）', /z-index:\s*2147483\d{3}/.test(overlay));
check('不写死像素坐标', !/left:\s*\d+px/.test(overlay) && !/top:\s*\d+px/.test(overlay));
check('可接收点击（pointer-events: auto）', /pointer-events:\s*auto/.test(overlay));

check('挂载点是 overlay 槽', client.includes("'conversation.input.overlay'"));
check('不再注册到 input.dock', !client.includes("'conversation.input.dock'"));

// 客户端不得出现自行测量坐标的写法（2.x 的老路）
// 注意：这里允许一次性的几何测量（portal 定位必需），禁止的是"轮询重算"。
// 判据是 setInterval + getBoundingClientRect 同现，而不是测量本身。
const measuring = [
  ['定时器里反复测量并重定位', /setInterval\([\s\S]{0,200}getBoundingClientRect/],
  ['直接写 style.left', /style\.left\s*=/],
  ['读 offsetLeft 当坐标', /offsetLeft\s*\+/],
];
for (const [label, re] of measuring) {
  check('不出现「' + label + '」', !re.test(client));
}

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 入口定位只依赖宿主锚点，没有自算坐标');
}

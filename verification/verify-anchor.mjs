/**
 * 浮层定位验证：把 Popover.place() 的三种真实几何喂进去，断言它按预期选向与钳制。
 *
 * R4 要求"浮层不被遮挡"。之前只有"能开能关"的断言，位置正确性是空的。
 * 这里给 anchor 伪造 getBoundingClientRect，看真实代码算出来的 style。
 *
 * 断言项：
 *   1. anchor 在视口下半部 → 向上展开（有 bottom，无 top）
 *   2. anchor 在视口上半部 → 向下展开（有 top，无 bottom）
 *   3. anchor 靠右 → left 被钳制，浮层右边不出视口
 *   4. 浮层宽度不超过视口 - 24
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
// react-dom 的调度器会读 window.event，必须挂到全局
globalThis.window = window;
globalThis.document = document;
globalThis.CustomEvent = window.CustomEvent; // bundle 里 new CustomEvent 用全局，测试须对齐 jsdom window

// 视口 1024x768（jsdom 默认），显式声明避免依赖默认值
Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
window.fetch = () => Promise.reject(new Error('no network'));

const registered = [];
window.__ModuleLoader__ = { load: row => registered.push(row) };
new Function('window', 'document', 'localStorage', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', readFileSync(join(PKG, 'lib', 'client.js'), 'utf8'))(
  window, document, window.localStorage, window.fetch,
  cb => window.setTimeout(cb, 0), id => window.clearTimeout(id),
);

const moduleFace = registered[0].factory(spec => {
  if (spec === 'react') return React;
  if (spec === 'react-dom') return req('react-dom');
  throw new Error('unexpected external: ' + spec);
});

let DockEntry = null;
moduleFace.apply({
  slots: { inject: (name, factory) => factory(), register: (options, component) => { DockEntry = component; return () => {}; } },
  effect: () => {},
});

// jsdom 没有布局：给浮层一个可控高度，否则 place() 里的保守估计会改变选向判断
let popHeight = 200;
Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', {
  configurable: true,
  get() {
    return this.classList && this.classList.contains('dcui-pop') ? popHeight : 0;
  },
});

const useProjection = key => (key === 'todos' ? [] : key === 'goal' ? null : undefined);
const host = document.getElementById('root');
const reactRoot = createRoot(host);
await act(async () => { reactRoot.render(React.createElement(DockEntry, { useProjection })); });

// 任务与目标按钮已移除，浮层由设置按钮触发。
const trigger = document.querySelector('.dcui-iconbtn');
const slot = document.querySelector('.dcui-slot');

/** 给锚点伪造一条几何，然后打开浮层，返回浮层的内联样式。 */
async function openWith(rect) {
  slot.getBoundingClientRect = () => ({ ...rect, width: rect.right - rect.left, height: rect.bottom - rect.top, x: rect.left, y: rect.top, toJSON() {} });
  await act(async () => { trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  const pop = document.querySelector('.dcui-pop');
  const style = pop ? pop.style : null;
  const snapshot = style ? { left: style.left, top: style.top, bottom: style.bottom, width: style.width } : null;
  await act(async () => { trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  return snapshot;
}

// 1) 视口下半部 → 向上展开
const lower = await openWith({ left: 400, top: 700, right: 480, bottom: 730 });
check('下半部锚点向上展开（有 bottom）', !!lower && lower.bottom !== '' && lower.bottom !== undefined, JSON.stringify(lower));
check('下半部锚点不写 top', !!lower && (lower.top === '' || lower.top === undefined), String(lower && lower.top));

// 2) 视口上半部 → 向下展开
const upper = await openWith({ left: 400, top: 40, right: 480, bottom: 70 });
check('上半部锚点向下展开（有 top）', !!upper && upper.top !== '' && upper.top !== undefined, JSON.stringify(upper));
check('上半部锚点不写 bottom', !!upper && (upper.bottom === '' || upper.bottom === undefined), String(upper && upper.bottom));

// 3) 靠右锚点 → left 被钳制
const rightEdge = await openWith({ left: 980, top: 700, right: 1020, bottom: 730 });
const leftPx = rightEdge ? parseInt(String(rightEdge.left), 10) : NaN;
const widthPx = rightEdge ? parseInt(String(rightEdge.width), 10) : NaN;
check('靠右锚点时 left 被钳制在视口内', Number.isFinite(leftPx) && leftPx >= 8 && leftPx + widthPx <= 1024, JSON.stringify(rightEdge));

// 4) 宽度上限
check('浮层宽度不超过视口 - 24', Number.isFinite(widthPx) && widthPx <= 1000, String(widthPx));

await act(async () => { reactRoot.unmount(); });
window.close();

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 浮层选向与视口钳制按预期工作');
}

// startSkinWatch 是常驻单例（有意不参与 cleanup：slot 卸载后样式通道仍要在）。
// 它留下的 setInterval 会让 node 进程不退出，所以测试跑完必须显式退出 ——
// 靠 process.exitCode 只是设了退出码，事件循环还在转。
process.exit(process.exitCode ?? 0);

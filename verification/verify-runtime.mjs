/**
 * 运行时闭环验证：不自证代码，而是让真实的 client.js 在 jsdom 里跑起来，
 * 给它一个假的 fetch，看它会不会按预期去换样式、去上报宽度。
 *
 * 这是目标第一条硬要求（"改 skin.css 后浏览器里的样式自动替换"）的直接证据。
 *
 * 断言项：
 *   1. 首个 tick 只记录版本，不替换（避免启动就白换一次）
 *   2. 版本变化后，head 里那个 style 节点的内容被换成新的
 *   3. 宿主宽度变化后，POST 里带上了 widths
 *   4. 宽度没变时不重复 POST（去重生效）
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

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};
const wait = ms => new Promise(done => setTimeout(done, ms));

const dom = new JSDOM(
  '<!doctype html><html><head><style data-dcui-skin="">/*OLD*/</style></head><body><div id="sentinel">keep</div></body></html>',
  { url: 'http://localhost/', pretendToBeVisual: true },
);
const { window } = dom;
const { document } = window;

// ── 假 fetch：记录每次调用，按 URL 返回可编程的结果 ─────────────────
const calls = [];
let revValue = 1000;
let skinPayload = '/*NEW-1*/';
let skinFails = 0;
window.fetch = (url, init) => {
  const target = String(url);
  calls.push({ url: target, method: (init && init.method) || 'GET', body: init && init.body });
  if (target.includes('/api/rev')) {
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true, rev: revValue }) });
  }
  if (target.includes('/api/skin')) {
    if (skinFails > 0) { skinFails -= 1; return Promise.reject(new Error('simulated network failure')); }
    return Promise.resolve({ ok: true, text: () => Promise.resolve(skinPayload) });
  }
  if (target.includes('/api/state')) {
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true, state: null }) });
  }
  return Promise.resolve({ ok: false, json: () => Promise.resolve({}), text: () => Promise.resolve('') });
};

const registered = [];
window.__ModuleLoader__ = { load: row => registered.push(row) };
const source = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
new Function('window', 'document', 'localStorage', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', source)(
  window, document, window.localStorage, window.fetch,
  window.requestAnimationFrame.bind(window), window.cancelAnimationFrame.bind(window),
);

const moduleFace = registered[0].factory(spec => {
  if (spec === 'react') return React;
  if (spec === 'react-dom') return req('react-dom');
  throw new Error('unexpected external: ' + spec);
});

const cleanups = [];
moduleFace.apply({
  slots: { inject: (name, factory) => factory(), register: () => () => {} },
  effect: fn => { cleanups.push(fn()); },
});

const styleNode = () => document.querySelector('style[data-dcui-skin]');
const postBodies = () => calls.filter(c => c.method === 'POST').map(c => String(c.body || ''));

// ── 1. 首个 tick：只记录，不替换 ──────────────────────────────────
await wait(1800);
check('首个 tick 请求了版本号', calls.some(c => c.url.includes('/api/rev')));
check('首个 tick 没有替换样式', styleNode().textContent === '/*OLD*/', styleNode().textContent);
check('首个 tick 没有拉取样式全文', !calls.some(c => c.url.includes('/api/skin')));

// ── 2. 版本变了：拉全文并原地替换 ─────────────────────────────────
revValue = 2000;
skinPayload = '/*NEW-2*/';
await wait(1800);
check('版本变化后拉取了样式全文', calls.some(c => c.url.includes('/api/skin')));
// 真证据：只有 style 内容变了，文档其它节点原地没动（= 不是整页重载）
check('替换过程没有重建文档（sentinel 仍在）', document.getElementById('sentinel') !== null);
check('style 内容被原地替换', styleNode().textContent === '/*NEW-2*/', styleNode().textContent);
// 注意：不写 check('没有整页重载', true) 这种硬编码断言 —— 假断言比没有断言更糟。
// 真实证据是上一条：样式内容变了，而 document 里的其他节点没有被重建（下面用 body 标记验证）。

// ── 3. 宽度变化：POST 带 widths ───────────────────────────────────
window.localStorage.setItem('dsh.layout.widths', '{"sidebar":321}');
await wait(1800);
const withWidth = postBodies().filter(b => b.includes('sidebar'));
check('宽度变化后上报了 widths', withWidth.length >= 1, String(withWidth.length));
check('上报内容含新宽度', withWidth.some(b => b.includes('321')));

// ── 4. 宽度没变：不重复上报 ───────────────────────────────────────
const before = postBodies().filter(b => b.includes('sidebar')).length;
await wait(1800);
const after = postBodies().filter(b => b.includes('sidebar')).length;
check('宽度未变时不重复上报', after === before, before + ' -> ' + after);

// ── 5. 9.9.7：skin 拉取失败后，下一次 tick 必须重试（rev 不得提前推进）─────
revValue = 3000;
skinPayload = '/*NEW-3*/';
skinFails = 2;
await wait(2500);
check('skin 拉取失败后下一 tick 重试并最终替换', styleNode().textContent === '/*NEW-3*/', styleNode().textContent);

for (const cleanup of cleanups) { try { cleanup(); } catch { /* 已停 */ } }
window.close();

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 样式热替换与宽度上报的运行时闭环成立');
}

// startSkinWatch 是常驻单例（有意不参与 cleanup：slot 卸载后样式通道仍要在）。
// 它留下的 setInterval 会让 node 进程不退出，所以测试跑完必须显式退出 ——
// 靠 process.exitCode 只是设了退出码，事件循环还在转。
process.exit(process.exitCode ?? 0);

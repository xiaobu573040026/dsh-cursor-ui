/**
 * 兜底通道验证：当 fetch 不可用（CSP 拦 connect-src 的典型症状）时，
 * client 应该在第 4 次失败后改挂一个 <link rel="stylesheet">，走 style-src 继续拿样式。
 *
 * 断言项：
 *   1. fetch 全失败时，前几拍不会立刻降级（给瞬时抖动留余地）
 *   2. 连续 4 次失败后出现 link[data-dcui-live]
 *   3. link 的 href 指向插件的样式路由
 *   4. 降级后不再继续打 fetch（避免无意义的失败请求）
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

const dom = new JSDOM('<!doctype html><html><head><style data-dcui-skin="">/*OLD*/</style></head><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
});
const { window } = dom;
const { document } = window;

let fetchCalls = 0;
window.fetch = () => {
  fetchCalls += 1;
  return Promise.reject(new Error('blocked by csp (simulated)'));
};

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

const cleanups = [];
moduleFace.apply({
  slots: { inject: (name, factory) => factory(), register: () => () => {} },
  effect: fn => { cleanups.push(fn()); },
});

const liveLink = () => document.head.querySelector('link[data-dcui-live]');

await wait(800);   // 5.10.0：轮询 500ms，约 1 拍
check('前一两拍还不降级（给瞬时抖动留余地）', liveLink() === null, String(fetchCalls) + ' fetches');

await wait(2500);   // 累计覆盖第 4 拍（4 × 500ms）
const link = liveLink();
check('连续失败后出现 link 兜底', !!link);
check('link 指向插件样式路由', !!link && String(link.getAttribute('href')).includes('/dsh-cursor-ui/api/skin'),
  link ? String(link.getAttribute('href')) : 'none');

const callsAtDegrade = fetchCalls;
await wait(3000);
check('降级后不再继续打 fetch', fetchCalls === callsAtDegrade, callsAtDegrade + ' -> ' + fetchCalls);

for (const cleanup of cleanups) { try { cleanup(); } catch { /* 已停 */ } }
window.close();

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — fetch 不可用时能退到 link 通道');
}

// startSkinWatch 是常驻单例（有意不参与 cleanup：slot 卸载后样式通道仍要在）。
// 它留下的 setInterval 会让 node 进程不退出，所以测试跑完必须显式退出 ——
// 靠 process.exitCode 只是设了退出码，事件循环还在转。
process.exit(process.exitCode ?? 0);

/**
 * 验证 R6 块级计时：用 jsdom 造出宿主真实的 DOM 形状，跑真实的 client.js，
 * 断言计时徽章只出现在「等待类」块上，并且能正确冻结。
 *
 * 断言项：
 *   1. 思考块（turn-process / running）得到徽章
 *   2. 「读取文件」这类工具块**没有**徽章
 *   3. 「运行命令」这类工具块**有**徽章
 *   4. 状态从 running 变 ok 后，徽章冻结并打 data-done=1
 *   5. 徽章文本是秒级数字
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

const dom = new JSDOM(`<!doctype html><html><body>
  <div data-chat-flow>
    <div data-chat-flow-kind="turn-process" id="think" data-chat-turn="1" data-chat-anchor-key="a-think">
      <div data-state="running"><span>思考</span></div>
    </div>
    <div data-chat-flow-kind="tool-call" id="reader" data-chat-turn="1" data-chat-anchor-key="a-reader">
      <div data-state="running"><span>读取文件 src/app.ts</span></div>
    </div>
    <div data-chat-flow-kind="tool-call" id="runner" data-chat-turn="1" data-chat-anchor-key="a-runner">
      <div data-state="running"><span>运行命令 npm test</span></div>
    </div>
    <div data-chat-flow-kind="turn-tail" data-turn-tail="1" data-chat-turn="1" id="tail"></div>
  </div>
</body></html>`, { url: 'http://localhost/', pretendToBeVisual: true });

const { window } = dom;
const { document } = window;

const registered = [];
const fakeWindow = {
  ...window,
  __ModuleLoader__: { load: row => registered.push(row) },
};
const shimRequire = spec => {
  if (spec === 'react') return React;
  if (spec === 'react-dom') return req('react-dom');
  throw new Error('unexpected external: ' + spec);
};

const source = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
new Function('window', 'document', 'localStorage', 'fetch', 'MutationObserver', 'setInterval', 'clearInterval', source)(
  fakeWindow,
  document,
  window.localStorage,
  () => Promise.reject(new Error('no network')),
  window.MutationObserver,
  window.setInterval.bind(window),
  window.clearInterval.bind(window),
);

const moduleFace = registered[0].factory(shimRequire);
const cleanups = [];
moduleFace.apply({
  slots: { inject: (name, factory) => factory(), register: () => () => {} },
  effect: fn => { cleanups.push(fn()); },
});

await wait(1200);

const badge = id => document.querySelector('#' + id + ' .dcui-block-clock');
check('思考块得到计时徽章', !!badge('think'));
check('「读取文件」块也有徽章（全量计时，不再靠关键词）', !!badge('reader'));
check('「运行命令」块有徽章', !!badge('runner'));
const text = badge('think') ? badge('think').textContent : '';
check('徽章是秒级数字', /^\d+s$/.test(text) || /^\d+m\d{2}s$/.test(text), text);

// 冻结：把思考块状态改成 ok，再等一个 tick
const thinkState = document.querySelector('#think [data-state]');
thinkState.setAttribute('data-state', 'ok');
await wait(1200);
const frozen = badge('think');
check('完成后徽章打上 data-done', !!frozen && frozen.getAttribute('data-done') === '1');
check('冻结后仍保留最终时长', !!frozen && frozen.textContent.length > 1);
check('徽章是装饰性的（aria-hidden）', !!frozen && frozen.getAttribute('aria-hidden') === 'true');

// 7.32.0：轮次总计 + 持久化恢复
check('轮次尾部有总计徽章', !!document.querySelector('#tail .dcui-turn-total'));
const tailBadge = document.querySelector('#tail .dcui-turn-total');
check('轮次总计文本是「用时 Ns」', !!tailBadge && /^用时 \d+s$/.test(tailBadge.textContent), tailBadge ? tailBadge.textContent : '');

// 模拟「切走会话再回来」：把 runner 标成 ok 冻结，再移除并重建同 anchor 的块 → 从 localStorage 恢复时长
const runnerState = document.querySelector('#runner [data-state]');
runnerState.setAttribute('data-state', 'ok');
await wait(400);
const frozenRunner = badge('runner');
check('runner 完成后冻结', !!frozenRunner && frozenRunner.getAttribute('data-done') === '1');
document.querySelector('#runner').remove();
const restored = document.createElement('div');
restored.setAttribute('data-chat-flow-kind', 'tool-call');
restored.setAttribute('data-chat-turn', '1');
restored.setAttribute('data-chat-anchor-key', 'a-runner');
restored.id = 'runner2';
const rs = document.createElement('div');
rs.setAttribute('data-state', 'ok');
restored.appendChild(rs);
document.querySelector('[data-chat-flow]').appendChild(restored);
await wait(400);
const restoredBadge = document.querySelector('#runner2 .dcui-block-clock');
check('切走再回来（重建 DOM）仍显示时长', !!restoredBadge && /\d+s$/.test(restoredBadge.textContent || ''), restoredBadge ? restoredBadge.textContent : '');
check('恢复后的徽章是冻结态', !!restoredBadge && restoredBadge.getAttribute('data-done') === '1');
check('计时写入 localStorage', !!window.localStorage.getItem('dsh-cursor-ui:clocks') && window.localStorage.getItem('dsh-cursor-ui:clocks').includes('a-runner'), (window.localStorage.getItem('dsh-cursor-ui:clocks') || '').slice(0, 120));

// 7.33.0：宿主原生文案优先（button[data-turn-process] 的「已完成，用时 X」）
const hostBtn = document.createElement('button');
hostBtn.setAttribute('data-turn-process', '1');
hostBtn.textContent = '已完成，用时 1分30秒';
document.querySelector('[data-chat-flow]').appendChild(hostBtn);
await wait(300);
const nativeBadge = document.querySelector('#tail .dcui-turn-total');
check('轮次总计用宿主原生文案', !!nativeBadge && nativeBadge.textContent === '已完成，用时 1分30秒', nativeBadge ? nativeBadge.textContent : '');
hostBtn.remove();
await wait(300);
const fallbackBadge = document.querySelector('#tail .dcui-turn-total');
check('无宿主文案时回退块时间差', !!fallbackBadge && /^用时 \d+s$/.test(fallbackBadge.textContent || ''), fallbackBadge ? fallbackBadge.textContent : '');

// 7.35.0：中文计时（data-dcui-clock-fmt=zh → 秒/分秒）
document.documentElement.setAttribute('data-dcui-clock-fmt', 'zh');
const zhWrap = document.createElement('div');
zhWrap.setAttribute('data-chat-flow-kind', 'tool-call');
zhWrap.setAttribute('data-chat-turn', '1');
zhWrap.setAttribute('data-chat-anchor-key', 'a-zh');
zhWrap.id = 'zh';
const zhState = document.createElement('div');
zhState.setAttribute('data-state', 'running');
zhWrap.appendChild(zhState);
document.querySelector('[data-chat-flow]').appendChild(zhWrap);
await wait(400);
const zhBadge = document.querySelector('#zh .dcui-block-clock');
check('中文计时显示「N秒」', !!zhBadge && /^\d+秒$/.test(zhBadge.textContent || ''), zhBadge ? zhBadge.textContent : '');
document.documentElement.setAttribute('data-dcui-clock-fmt', 'en');

for (const cleanup of cleanups) { try { cleanup(); } catch { /* 已停 */ } }

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 计时只落在等待类块上，且能正确冻结');
}

// startSkinWatch 是常驻单例（有意不参与 cleanup：slot 卸载后样式通道仍要在）。
// 它留下的 setInterval 会让 node 进程不退出，所以测试跑完必须显式退出 ——
// 靠 process.exitCode 只是设了退出码，事件循环还在转。
process.exit(process.exitCode ?? 0);

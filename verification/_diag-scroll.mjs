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
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom; const { document } = window;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.window = window; globalThis.document = document; globalThis.CustomEvent = window.CustomEvent;
const registered = [];
window.__ModuleLoader__ = { load: row => registered.push(row) };
new Function('window', 'document', 'localStorage', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', 'console', client)(
  window, document, window.localStorage,
  () => Promise.reject(new Error('no network')),
  window.requestAnimationFrame.bind(window), window.cancelAnimationFrame.bind(window), console);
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
const host = document.getElementById('root');
const root = createRoot(host);
await act(async () => { root.render(React.createElement(DockEntry, { useProjection: () => undefined })); });
const trigger = document.querySelector('.dcui-iconbtn');
await act(async () => { trigger.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
await act(async () => { await new Promise(r => setTimeout(r, 100)); });
const pop = () => document.querySelector('.dcui-pop');
const node = pop();
const firstFocusable = node.querySelector('input, select, textarea, button, [tabindex]:not([tabindex="-1"])');
console.log('firstFocusable=', firstFocusable && firstFocusable.className);
node.scrollTop = 500;
const sw = Array.from(node.querySelectorAll('button[role="switch"]')).find(b => b.offsetParent !== null || true);
console.log('pane=', node.getAttribute('data-active-pane'), 'switch found=', !!sw);
if (sw) sw.focus();
const before = document.activeElement;
if (sw) {
  await act(async () => { sw.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await new Promise(r => setTimeout(r, 120)); });
}
const after = document.activeElement;
console.log('before=', before && before.className, ' after=', after && after.className);
console.log('activeElement is firstFocusable?', after === firstFocusable);
console.log('scrollTop now=', node.scrollTop);
process.exit(0);

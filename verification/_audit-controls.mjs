import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const constSrc = readFileSync(join(PKG, 'lib', 'client', '00-constants.js'), 'utf8');
let storage = readFileSync(join(PKG, 'lib', 'client', '02-storage.js'), 'utf8');
// 1) DEFAULTS 键 + 默认值 + 注释枚举
const keys = [];
for (const m of constSrc.matchAll(/^\s{2}(\w+):\s*'([^']*)',?\s*\/\/\s*(.*)$/gm)) {
  const [, key, def, comment] = m;
  const enums = (comment.match(/\(([^()]+)\)/) || [])[1] || '';
  const vals = enums.split('/').map(s => s.trim()).filter(s => /^[a-z0-9_-]+$/i.test(s));
  keys.push({ key, def, vals });
}
// 2) key → attr（在 02-storage 的 value.key 出现处前后窗口找 data-dcui-*）
function attrsOfKey(key) {
  const out = new Set();
  const needle = 'value.' + key;
  let i = 0;
  while ((i = storage.indexOf(needle, i)) >= 0) {
    const win = storage.slice(Math.max(0, i - 120), i + 300);
    for (const m of win.matchAll(/data-dcui-[a-z0-9-]+/g)) out.add(m[0]);
    i += needle.length;
  }
  return [...out];
}
// 3) CSS 值域
let css = '';
for (const layer of ['global', 'conversation']) {
  const dir = join(PKG, 'assets', 'css', layer);
  for (const f of readdirSync(dir)) css += readFileSync(join(dir, f), 'utf8');
}
css += readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
const cssVals = new Map();
for (const m of css.matchAll(/\[(data-dcui-[a-z0-9-]+)(?:="([^"]*)")?\]/g)) {
  const [, attr, v] = m;
  if (!cssVals.has(attr)) cssVals.set(attr, new Set());
  cssVals.get(attr).add(v === undefined ? '<bare>' : v);
}
// 4) JS 消费
let js = '';
for (const f of readdirSync(join(PKG, 'lib', 'client'))) if (f.endsWith('.js')) js += readFileSync(join(PKG, 'lib', 'client', f), 'utf8');
const jsUsed = new Set();
for (const m of js.matchAll(/getAttribute\('(data-dcui-[a-z0-9-]+)'\)/g)) jsUsed.add(m[1]);
// 5) 审计
const noAttr = [], noRef = [], missVals = [];
for (const { key, def, vals } of keys) {
  const attrs = attrsOfKey(key);
  if (!attrs.length) { noAttr.push(key); continue; }
  let anyRef = false, anyCss = false;
  for (const a of attrs) {
    if (cssVals.has(a)) anyCss = true;
    if (cssVals.has(a) || jsUsed.has(a)) anyRef = true;
    const set = cssVals.get(a);
    if (set && vals.length) for (const v of vals) {
      if (v !== def && !set.has(v)) missVals.push(key + '=' + v + ' (' + a + ')');
    }
  }
  if (!anyRef) noRef.push(key + ' -> ' + attrs.join(','));
}
console.log('keys=' + keys.length + '  noAttr=' + noAttr.length + '  noRef=' + noRef.length + '  missVals=' + missVals.length);
console.log('noAttr:', JSON.stringify(noAttr));
console.log('noRef:', JSON.stringify(noRef));
console.log('missVals:', JSON.stringify(missVals));
// 附：被 CSS 引用但 project 里未出现的 attr（可能是死样式）
const projAttrs = new Set([...storage.matchAll(/data-dcui-[a-z0-9-]+/g)].map(m => m[0]));
for (const f of readdirSync(join(PKG, 'lib', 'client'))) if (f.endsWith('.js')) {
  const src = readFileSync(join(PKG, 'lib', 'client', f), 'utf8');
  for (const m of src.matchAll(/data-dcui-[a-z0-9-]+/g)) projAttrs.add(m[0]);
}
const cssOnly = [...cssVals.keys()].filter(a => !projAttrs.has(a));
console.log('CSS 有但 JS 从未写的属性 (' + cssOnly.length + '):', JSON.stringify(cssOnly.slice(0, 40)));
process.exit(0);
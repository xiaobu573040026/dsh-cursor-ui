import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(PKG, 'lib', 'client');
let all = '';
const perFile = {};
for (const f of readdirSync(dir)) {
  if (!f.endsWith('.js')) continue;
  const s = readFileSync(join(dir, f), 'utf8');
  perFile[f] = s;
  all += s;
}
// 1) DEFAULTS
const constSrc = perFile['00-constants.js'] || '';
const defaults = new Map();
for (const m of constSrc.matchAll(/^\s{2}(\w+):\s*(?:'([^']*)'|(true|false)|(\d+)),?\s*\/\/(.*)$/gm)) {
  const key = m[1];
  const def = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
  const comment = m[5] || '';
  const en = (comment.match(/\(([^()]+)\)/) || [])[1] || '';
  const vals = en.split('/').map(x => x.trim()).filter(x => /^[a-z0-9_-]+$/i.test(x));
  defaults.set(key, { def, vals });
}
// 2) 控件：seg('key', [...]) 与 h(Seg, {...value: value.key, options: [...]...}) 与 h(Switch ... update({key: ... on/off})}
const ui = new Map(); // key -> Set(values)
function addUI(k, v) { if (!ui.has(k)) ui.set(k, new Set()); if (v) ui.get(k).add(v); }
// seg('key', [ ... ])
for (const m of all.matchAll(/seg\('(\w+)'\s*,\s*\[([\s\S]*?)\]\)/g)) {
  const key = m[1], body = m[2];
  for (const vm of body.matchAll(/value:\s*'([^']+)'/g)) addUI(key, vm[1]);
}
// h(Seg, { ... value: value.X ... options: [...] })
for (const m of all.matchAll(/h\(Seg\s*,\s*\{[\s\S]{0,300}?value:\s*value\.(\w+)[\s\S]{0,100}?options:\s*\[([\s\S]*?)\]/g)) {
  const key = m[1], body = m[2];
  for (const vm of body.matchAll(/value:\s*'([^']+)'/g)) addUI(key, vm[1]);
}
// h(Select, { ... value: value.X ... options: [...] })
for (const m of all.matchAll(/h\(Select\s*,\s*\{[\s\S]{0,300}?value:\s*value\.(\w+)[\s\S]{0,100}?options:\s*\[([\s\S]*?)\]/g)) {
  const key = m[1], body = m[2];
  for (const vm of body.matchAll(/value:\s*'([^']+)'/g)) addUI(key, vm[1]);
}
// 3) CSS 值域
let css = '';
for (const layer of ['global', 'conversation']) {
  const d = join(PKG, 'assets', 'css', layer);
  for (const f of readdirSync(d)) css += readFileSync(join(d, f), 'utf8');
}
css += readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
const cssVals = new Map();
for (const m of css.matchAll(/\[(data-dcui-[a-z0-9-]+)(?:="([^"]*)")?\]/g)) {
  if (!cssVals.has(m[1])) cssVals.set(m[1], new Set());
  cssVals.get(m[1]).add(m[2] === undefined ? '<bare>' : m[2]);
}
// 4) key -> attrs
function attrsOfKey(key) {
  const out = new Set(); const needle = 'value.' + key; let i = 0;
  const st = perFile['02-storage.js'] || '';
  while ((i = st.indexOf(needle, i)) >= 0) {
    const win = st.slice(Math.max(0, i - 120), i + 300);
    for (const m of win.matchAll(/data-dcui-[a-z0-9-]+/g)) out.add(m[0]);
    i += needle.length;
  }
  return [...out];
}
// 5) 审计：控件选项 vs CSS 值域
const noEffect = [];
for (const [key, vals] of ui) {
  const attrs = attrsOfKey(key);
  if (!attrs.length) { noEffect.push(key + ' 无属性投影'); continue; }
  for (const v of vals) {
    let hit = false;
    for (const a of attrs) {
      const set = cssVals.get(a);
      if (set && (set.has(v) || set.has('<' + 'bare>') && v === 'on')) hit = true;
      if (set && set.has('<bare>')) hit = true; // 存在属性即生效（布尔/带值均可）
    }
    if (!hit) noEffect.push(key + '=' + v + ' (attrs: ' + attrs.join(',') + ')');
  }
}
// 6) 默认值不在控件选项里（说明该键的默认档在 UI 上选不到）
const defNotInUI = [];
for (const [key, vals] of ui) {
  const d = defaults.get(key);
  if (d && !vals.has(d.def)) defNotInUI.push(key + ' def=' + d.def + ' ui=' + [...vals].join('/'));
}
// 7) 控件选项不在 DEFAULTS 注释枚举里（可能注释不全，或选项值写错）
const uiNotInEnum = [];
for (const [key, vals] of ui) {
  const d = defaults.get(key);
  if (d && d.vals.length) for (const v of vals) if (!d.vals.includes(v)) uiNotInEnum.push(key + '=' + v + ' (enum: ' + d.vals.join('/') + ')');
}
console.log('defaults=' + defaults.size + ' uiKeys=' + ui.size + ' noEffect=' + noEffect.length + ' defNotInUI=' + defNotInUI.length + ' uiNotInEnum=' + uiNotInEnum.length);
console.log('noEffect:', JSON.stringify(noEffect.slice(0, 50)));
console.log('defNotInUI:', JSON.stringify(defNotInUI.slice(0, 50)));
console.log('uiNotInEnum:', JSON.stringify(uiNotInEnum.slice(0, 80)));
process.exit(0);
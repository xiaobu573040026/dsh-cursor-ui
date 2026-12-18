/**
 * 样式规范门禁（8.1.3）：所有开关对应的样式效果必须走设计 token，不能随意硬编码。
 * 为什么需要：用户要求「所有开关对应样式效果都需要规范 不能随意」——硬编码圆角/颜色
 * 会让同类块在不同开关下圆角不一致（真机实测：统一卡片语言曾被 4/5/6/8/10px 五种圆角拆散）。
 * 断言：
 *   1. 组件层零硬编码 border-radius（必须 var(--dcui-radius-*)）
 *   2. 硬编码颜色只允许白名单（bg 档位色值定义、阴影黑）
 *   3. 覆盖宿主的卡片描边必须用 stroke-bold（l1/l2 近白背景不可见，实测过）
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const failures = [];
const check = (name, ok, detail) => { if (!ok) failures.push(name + (detail ? ': ' + detail : '')); console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : '')); };
const files = [];
for (const layer of ['', 'global', 'conversation']) {
  const d = join(PKG, 'assets', 'css', layer);
  try { for (const f of readdirSync(d)) if (f.endsWith('.css')) files.push({ name: (layer || 'root') + '/' + f, path: join(d, f) }); } catch (error) {}
}
const hardRadius = [], hardColor = [], weakStrokeCard = [];
// 已知合规硬编码色：bg 档位色值定义（paper/slate）与阴影黑
const COLOR_OK = /data-dcui-bg="(paper|slate)"|rgb\(0 0 0 \//;
for (const f of files) {
  const src = readFileSync(f.path, 'utf8');
  src.split('\n').forEach((line, i) => {
    if (/^\s*(\/\*|\*)/.test(line)) return;
    const tag = f.name + ':' + (i + 1);
    for (const m of line.matchAll(/border-radius:\s*\d+(\.\d+)?(px|rem|em)/g)) hardRadius.push(tag + ' ' + m[0]);
    const noVar = line.replace(/var\([^)]*\)/g, 'VAR');
    for (const m of noVar.matchAll(/(color|background|background-color|border-color|box-shadow|fill|stroke):[^;]*?((#[0-9a-fA-F]{3,8})\b|rgba?\()/g)) { if (!COLOR_OK.test(line)) hardColor.push(tag + ' ' + m[1]); }
    // 卡片描边档位：统一卡片语言的规则必须 stroke-bold（stroke=l1 近白不可见）
    if (/box-shadow: inset 0 0 0 1px var\(--dcui-stroke\)/.test(line)) weakStrokeCard.push(tag);
  });
}
check('组件层零硬编码 border-radius', hardRadius.length === 0, hardRadius.slice(0, 5).join(' | '));
check('硬编码颜色只在白名单（bg 色值/阴影黑）', hardColor.length === 0, hardColor.slice(0, 5).join(' | '));
check('卡片描边不用最浅档 stroke（l1 近白不可见）', weakStrokeCard.length === 0, weakStrokeCard.slice(0, 5).join(' | '));
// ── 继承层开关规则（skin-base 里 html[data-dcui-*] 规则）同纪律 ──
const base = readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
const bStar = [], bRadius = [], bDur = [];
const RAINBOW = new Set(['#ff4d6d', '#f9a826', '#37d67a', '#4d9fff', '#a56bff']); // 彩虹渐变设计色白名单
base.split('\n').forEach((line, i) => {
  if (!/\[data-dcui-[a-z-]+="/.test(line)) return;
  const tag = 'skin-base:' + (i + 1);
  if (/\*::/.test(line)) bStar.push(tag);
  for (const m of line.matchAll(/border-radius:\s*\d+(\.\d+)?(px|rem|em)/g)) bRadius.push(tag + ' ' + m[0]);
  const tNoVar = line.replace(/var\([^)]*\)/g, 'VAR');
  for (const m of tNoVar.matchAll(/transition:[^;]*?(\d+(\.\d+)?m?s)/g)) { const v = m[1]; if (!/^\d{2,}s$/.test(v)) bDur.push(tag + ' ' + v); }
});
check('继承层开关规则零通配符（*::-webkit 性能隐患）', bStar.length === 0, bStar.slice(0, 4).join(' | '));
check('继承层开关规则圆角全 token（档位值必须一致）', bRadius.length === 0, bRadius.slice(0, 5).join(' | '));
check('继承层开关规则过渡时长走 dur token', bDur.length === 0, bDur.slice(0, 5).join(' | '));
// ── 8.1.5 · token 嵌套 var 必须带 fallback（真机根因：--dcui-stroke-bold: var(--dsw-alias-border-l4) 无 fallback，
//    l4 在部分继承链未定义 → 变量级联失效 → 用它的所有 box-shadow 整条 invalid 回退 none，外层 fallback 救不了）──
const tokens = readFileSync(join(PKG, 'assets', 'css', '00-tokens.css'), 'utf8');
const noFallback = [];
tokens.split('\n').forEach((line, i) => {
  const m = line.match(/(--dcui-[a-z0-9-]+):\s*var\((--[a-z0-9-]+)\)\s*;/);
  if (m) noFallback.push('L' + (i + 1) + ' ' + m[1]);
});
check('token 嵌套 var 全部带 fallback（防级联失效吞掉整条声明）', noFallback.length === 0, noFallback.slice(0, 6).join(' | '));
// 9.9.6：死 token 审计 —— --dcui-* 定义必须被 var() 引用或被 JS 读写（防「定义了没人用」）
{
  let allCss = '';
  for (const f of files) allCss += readFileSync(f.path, 'utf8');
  allCss += readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
  let allJs = '';
  try { allJs = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8'); } catch (error) {}
  const defs = [...new Set([...allCss.matchAll(/(--dcui-[a-z0-9-]+)\s*:/g)].map(m => m[1]))];
  const dead = defs.filter(v => !allCss.includes('var(' + v) && !allJs.includes(v));
  check('无未引用的 --dcui token（死 token）', dead.length === 0, dead.slice(0, 8).join(', '));
}
if (failures.length) { console.log('RESULT: FAIL (' + failures.length + ')'); for (const failure of failures) console.log('  - ' + failure); process.exit(1); }
console.log('RESULT: PASS — 样式规范：圆角全 token、颜色白名单、描边档位正确');

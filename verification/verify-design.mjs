/**
 * 验证「设计文档与 CSS 变量一一对应」。
 * 不靠人眼：解析 skin.css 的 token 定义集合，解析 DESIGN-SYSTEM.md 的 token 表集合，
 * 两个集合必须完全相等（双向差集都为空）。
 *
 * 断言项：
 *   1. CSS 里每个 --dcui-* token 都出现在文档表里
 *   2. 文档表里每一行都对应 CSS 里真实存在的 token（防手写膨胀）
 *   3. token 数量两边一致
 *   4. 组件层不出现裸十六进制颜色（除已声明的 2 处 fallback）
 *   5. 组件层不出现未定义 token（引用了但没定义）
 */
import { readFileSync } from 'node:fs';
import { readComponentCss, readSkinCss } from './lib/skin.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const css = readComponentCss();
const doc = readFileSync(join(PKG, 'DESIGN-SYSTEM.md'), 'utf8');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

// ── CSS 里的定义 ────────────────────────────────────────────────────
const defined = new Set();
for (const line of css.split('\n')) {
  const m = /^\s*(--dcui-[a-z0-9-]+)\s*:\s*[^;]+;/.exec(line);
  if (m) defined.add(m[1]);
}

// ── 文档表里的行 ────────────────────────────────────────────────────
const documented = new Set();
for (const line of doc.split('\n')) {
  const m = /^\|\s*(--dcui-[a-z0-9-]+)\s*\|/.exec(line);
  if (m) documented.add(m[1]);
}

check('CSS 至少定义了 40 个 token', defined.size >= 40, String(defined.size));
check('文档表至少收录 40 个 token', documented.size >= 40, String(documented.size));

const missingInDoc = [...defined].filter(name => !documented.has(name));
const staleInDoc = [...documented].filter(name => !defined.has(name));
check('CSS 定义的 token 全部写进文档', missingInDoc.length === 0, missingInDoc.join(', '));
check('文档不含凭空出现的 token', staleInDoc.length === 0, staleInDoc.join(', '));
check('token 数量一致', defined.size === documented.size, defined.size + ' vs ' + documented.size);

// ── 组件层纪律 ──────────────────────────────────────────────────────
const hexes = [...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0]);
check('十六进制颜色只允许 2 处 fallback', hexes.length <= 2, hexes.join(', '));

const referenced = new Set();
for (const m of css.matchAll(/var\((--dcui-[a-z0-9-]+)/g)) referenced.add(m[1]);
const undef = [...referenced].filter(name => !defined.has(name));
check('引用的 token 都有定义', undef.length === 0, undef.join(', '));

// ── 结构纪律 ────────────────────────────────────────────────────────
check('设计文档标注了生成来源', doc.includes('design-template.md'));
check('模板文件存在', (() => { try { readFileSync(join(PKG, 'verification', 'design-template.md')); return true; } catch { return false; } })());
check('变更纪律一节存在', doc.includes('## 8. 变更纪律'));
check('存在 L1 tokens 段落', css.includes('L1 · tokens'));
check('存在 L2 components 段落', css.includes('L2 · components'));
const open = (css.match(/\{/g) || []).length;
const close = (css.match(/\}/g) || []).length;
check('花括号配平', open === close, open + '/' + close);
// 7.6.0 选中态背景色：dcui-box-open 的 specificity 必须压过 chip 基础规则 (0,2,1)
{
  const skin = readSkinCss();
  check('选中态选择器带主题前缀(spec 0,3,1)', skin.includes('html:not([data-dcui-theme]) .dcui-chip.dcui-box-open'));
  check('无弱 specificity 的 box-open 规则', !/(^|\n)\.dcui-chip\.dcui-box-open\s*\{/.test(skin));
}

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 设计文档与 CSS 变量一一对应，组件层无越层颜色');
}

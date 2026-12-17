/**
 * 生成设计文档：design-template.md（叙述）+ assets/css 分层解析出的 token 表。
 *
 * 为什么要有这个脚本：之前 DESIGN-SYSTEM.md 是"手写叙述 + 脚本生成 token 表"，
 * 结果重跑生成会把手工修改冲掉（4.0.1 改的 4.1 节在 4.0.4 被覆盖回 dock 描述）。
 * 现在整篇都由模板生成，只有一个可编辑源：design-template.md。
 *
 * 用法：node verification/assemble-design.cjs
 */
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const PKG = path.resolve(HERE, '..');
// 组件层已拆成 assets/css 分层：根目录 → global/ → conversation/，每层按文件名排序。
// 这里必须与 host 的 ownLayerFiles() 用同一套顺序，否则文档里的 token 表会和实际样式分叉。
const cssDir = path.join(PKG, 'assets', 'css');
const cssNamesIn = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => name.endsWith('.css')).sort() : []);
const cssFiles = fs.existsSync(cssDir)
  ? [
      ...cssNamesIn(cssDir),
      ...['global', 'conversation'].flatMap(layer => cssNamesIn(path.join(cssDir, layer)).map(name => layer + '/' + name)),
    ]
  : [];
const css = cssFiles.length > 0
  ? cssFiles.map(name => fs.readFileSync(path.join(cssDir, name), 'utf8')).join('\n')
  : fs.readFileSync(path.join(PKG, 'assets', 'skin.css'), 'utf8');
const template = fs.readFileSync(path.join(HERE, 'design-template.md'), 'utf8');

const lines = css.split('\n');
const defs = [];
lines.forEach((line, index) => {
  const m = /^\s*(--dcui-[a-z0-9-]+)\s*:\s*([^;]+);/.exec(line);
  if (m) defs.push({ name: m[1], value: m[2].trim(), line: index + 1 });
});

const groups = {
  '间距 (space)': /^--dcui-space-/,
  '圆角 (radius)': /^--dcui-radius-/,
  '字号 (font)': /^--dcui-font-/,
  '行高 (leading)': /^--dcui-leading-/,
  '动效 (motion)': /^--dcui-(dur|ease)/,
  '尺寸 (metric)': /^--dcui-(control|icon|dot|lane)/,
  '色彩 (color)': /^--dcui-(fg|accent|surface|stroke|hover|on-accent)/,
  '状态 (state)': /^--dcui-state-/,
  '阴影 (shadow)': /^--dcui-shadow-/,
  '版面 (layout)': /^--dcui-(bubble|card)/,
};

let table = '## 附录 A · token 全量表（由 assets/css 分层解析生成）\n\n';
table += '> 本表由脚本直接读取 CSS 生成，不是手抄。共 ' + defs.length + ' 个 token。\n\n';
const used = new Set();
for (const [title, re] of Object.entries(groups)) {
  const rows = defs.filter(d => re.test(d.name));
  if (rows.length === 0) continue;
  rows.forEach(r => used.add(r.name));
  table += '### ' + title + '（' + rows.length + '）\n\n| token | 值 | 定义行 |\n|---|---|---|\n';
  for (const r of rows) table += '| ' + r.name + ' | ' + r.value.replace(/\|/g, '\\|') + ' | ' + r.line + ' |\n';
  table += '\n';
}
const rest = defs.filter(d => !used.has(d.name));
if (rest.length) {
  table += '### 其他（' + rest.length + '）\n\n| token | 值 | 定义行 |\n|---|---|---|\n';
  for (const r of rest) table += '| ' + r.name + ' | ' + r.value + ' | ' + r.line + ' |\n';
  table += '\n';
}

const out = template.replace('<!-- TOKEN_TABLE -->', table.trim());
fs.writeFileSync(path.join(PKG, 'DESIGN-SYSTEM.md'), out, 'utf8');
console.log('design doc regenerated: tokens=' + defs.length + ' bytes=' + out.length);

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
const out = { star: [], hex: [], radius: [], trans: [] };
src.split('\n').forEach((line, i) => {
  // 只看开关规则（含 data-dcui- 属性选择器）
  if (!/\[data-dcui-[a-z-]+="/.test(line)) return;
  const tag = 'L' + (i + 1);
  if (/(^|\s)\*\s*::?|-\w+|\*\)/.test(line) && /\*::?/.test(line)) out.star.push(tag + ' ' + line.trim().slice(0, 90));
  for (const m of line.matchAll(/#[0-9a-fA-F]{6}\b/g)) if (!line.includes('var(')) out.hex.push(tag + ' ' + m[0]);
  for (const m of line.matchAll(/border-radius:\s*\d+px/g)) out.radius.push(tag + ' ' + m[0]);
  for (const m of line.matchAll(/transition:[^;]*?(\d+(\.\d+)?m?s)/g)) out.trans.push(tag + ' ' + m[1]);
});
console.log('开关规则内通配符 (' + out.star.length + '):'); out.star.slice(0, 10).forEach(x => console.log('  ' + x));
console.log('开关规则内裸hex (' + out.hex.length + '):'); [...new Set(out.hex.map(x => x.split(' ')[1]))].forEach(h => console.log('  ' + h + ' ×' + out.hex.filter(x => x.includes(h)).length));
console.log('开关规则内硬编码圆角 (' + out.radius.length + '):'); out.radius.slice(0, 12).forEach(x => console.log('  ' + x));
console.log('开关规则内 transition 时长 (' + out.trans.length + '):'); [...new Set(out.trans.map(x => x.split(' ')[1]))].sort().forEach(d => console.log('  ' + d + ' ×' + out.trans.filter(x => x.endsWith(' ' + d)).length));
process.exit(0);
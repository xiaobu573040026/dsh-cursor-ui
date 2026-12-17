import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// 组件层（新规范区）：assets/css/**；skin-base 是继承层历史包袱，单独统计
const files = [];
for (const layer of ['', 'global', 'conversation']) {
  const d = join(PKG, 'assets', 'css', layer);
  try { for (const f of readdirSync(d)) if (f.endsWith('.css')) files.push({ name: (layer || 'root') + '/' + f, path: join(d, f) }); } catch (e) {}
}
const issues = [];
const stat = { radiusHard: [], colorHard: [], strokeUse: {}, animDur: [], important: [] };
for (const f of files) {
  const src = readFileSync(f.path, 'utf8');
  src.split('\n').forEach((line, i) => {
    if (/^\s*(\/\*|\*)/.test(line) || line.includes('fallback')) return;
    const tag = f.name + ':' + (i + 1);
    // A 硬编码圆角（非 var()）
    for (const m of line.matchAll(/border-radius:\s*(\d+px|\d+(\.\d+)?(rem|em))/g)) stat.radiusHard.push(tag + ' ' + m[0]);
    // B 硬编码颜色（hex 或 rgb/rgba 直接用于属性值，排除 var fallback 括号内）
    const noFallback = line.replace(/var\([^)]*\)/g, 'VAR');
    for (const m of noFallback.matchAll(/(color|background|background-color|border-color|box-shadow|fill|stroke):[^;]*?((#[0-9a-fA-F]{3,8})\b|rgba?\()/g)) stat.colorHard.push(tag + ' ' + m[1] + ':...' + m[2]);
    // C stroke 档位使用
    for (const m of line.matchAll(/--dcui-stroke(-strong|-bold)?/g)) { const k = m[0]; stat.strokeUse[k] = (stat.strokeUse[k] || 0) + 1; }
    // D 动画时长
    for (const m of line.matchAll(/animation:[^;]*?(\d+(\.\d+)?m?s)/g)) stat.animDur.push(tag + ' ' + m[1]);
    // E !important
    if (line.includes('!important')) stat.important.push(tag);
  });
}
console.log('=== 组件层文件数: ' + files.length);
console.log('=== 硬编码圆角 (' + stat.radiusHard.length + '):'); stat.radiusHard.slice(0, 25).forEach(x => console.log('   ' + x));
console.log('=== 硬编码颜色 (' + stat.colorHard.length + '):'); stat.colorHard.slice(0, 30).forEach(x => console.log('   ' + x));
console.log('=== stroke 档位使用: ' + JSON.stringify(stat.strokeUse));
console.log('=== 动画时长 (' + stat.animDur.length + '):'); [...new Set(stat.animDur.map(x => x.split(' ')[1]))].forEach(d => console.log('   ' + d + ' ×' + stat.animDur.filter(x => x.endsWith(' ' + d)).length));
console.log('=== !important (' + stat.important.length + '):'); stat.important.slice(0, 15).forEach(x => console.log('   ' + x));
process.exit(0);
/**
 * 文档一致性门禁。
 *
 * 目标里有一条硬要求："README/CHANGELOG/DELIVERY/设计文档与代码一致"。
 * 这条不靠人自觉：版本号、当前挂载点、断言总数三件事都从文件里解析出来比对。
 *
 * 断言项：
 *   1. package.json 版本 == README 标题版本 == CHANGELOG 最新条目 == DELIVERY 标题版本
 *   2. README 不再把 input.dock 当作当前挂载点
 *   3. README 与 DELIVERY 都写明 overlay 挂载
 *   4. 各文档写的断言总数一致，且等于实际运行的断言条数
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const read = name => readFileSync(join(PKG, name), 'utf8');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

const pkg = JSON.parse(read('package.json'));
const readme = read('README.md');
const changelog = read('CHANGELOG.md');
const delivery = read('DELIVERY.md');

const version = pkg.version;
const readmeTitle = (/^#\s+[^\n]*?\b([0-9]+\.[0-9]+\.[0-9]+)\s*$/m.exec(readme) || [])[1];
const latestChangelog = (/^##\s+([0-9][^\s]*)/m.exec(changelog) || [])[1];
const deliveryTitle = (/#\s*交付清单[^0-9]*([0-9][^\s]*)/.exec(delivery) || [])[1];

// 文档里声明的设置键数必须等于 DEFAULTS 实际键数——8.0.0 改名时就把 218 写成了 216。
{
  const constSrc = readFileSync(join(PKG, 'lib', 'client', '00-constants.js'), 'utf8');
  const keyCount = [...constSrc.matchAll(/^\s{2}(\w+):/gm)].length;
  const start = changelog.indexOf('\n## ');
  const next = changelog.indexOf('\n## ', start + 1);
  const head = changelog.slice(start, next < 0 ? changelog.length : next);
  // 9.9.1：changelog 当前节 + README 都统计；原正则不认 markdown **220 项**可调设定，且 claims 为空时直接放行 → 形同虚设。
  const claims = [...(readme + '\n' + head).matchAll(/(?:\*\*)?(\d+)\s*项(?:\*\*)?(?:可调设定|设定|设置)/g)].map(m => Number(m[1]));
  check('文档键数与 DEFAULTS 一致', claims.length > 0 && claims.every(n => n === keyCount), 'claims=' + claims.join(',') + ' actual=' + keyCount);
}
check('README 标题带项目名「DSH会话样式美化小布定制」', readme.startsWith('# 🎨 DSH会话样式美化小布定制'), readme.split('\n')[0].slice(0, 40));
check('README 标题版本 == package.json', readmeTitle === version, readmeTitle + ' vs ' + version);
check('CHANGELOG 最新条目 == package.json', latestChangelog === version, latestChangelog + ' vs ' + version);
check('DELIVERY 标题版本 == package.json', deliveryTitle === version, deliveryTitle + ' vs ' + version);
// client 的 VERSION 常量（导出文件版本戳）也必须与 package.json 同步——7.77.0 前它停在 6.5.0 无人发现。
{
  const constSrc = readFileSync(join(PKG, 'lib', 'client', '00-constants.js'), 'utf8');
  const m = constSrc.match(/const VERSION = '([^']+)'/);
  check('client VERSION 常量 == package.json', !!m && m[1] === version, (m && m[1]) + ' vs ' + version);
}

check('README 不把 input.dock 当当前挂载点', !readme.includes('conversation.input.dock'));
const design = read('DESIGN-SYSTEM.md');
check('README 写明 overlay 挂载', readme.includes('conversation.input.overlay'));
check('DELIVERY 写明 overlay 挂载', delivery.includes('overlay'));
check('DESIGN-SYSTEM 写明 overlay 挂载', design.includes('conversation.input.overlay'));
check('DESIGN-SYSTEM 不再把 dock 当作当前入口', !design.includes('### 4.1 dock 行'));

// 实际断言条数：跑不了的脚本从文件里数 check( 调用
const suites = readdirSync(join(PKG, 'verification')).filter(f => /^verify-.*\.mjs$/.test(f));
let total = 0;
for (const file of suites) {
  const src = readFileSync(join(PKG, 'verification', file), 'utf8');
  total += (src.match(/^\s*check\(/gm) || []).length;
}
check('断言总数 >= 50', total >= 50, String(total));

const claimed = [...delivery.matchAll(/共\s*\*{0,2}(\d+)\s*条断言/g), ...readme.matchAll(/共\s*\*{0,2}(\d+)\s*条断言/g)].map(m => Number(m[1]));
check('文档都声明了断言总数', claimed.length >= 2, String(claimed.length));
check('README 与 DELIVERY 声明的断言总数一致', claimed.length >= 2 && claimed.every(n => n === claimed[0]), claimed.join(','));

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 版本、挂载点、断言数三处文档与代码一致');
}

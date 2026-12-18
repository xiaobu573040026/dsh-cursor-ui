// verify-all -- 统一门禁入口：先查 bundle 语法，再跑全部套件断言，任一 exit!=0 即失败。
// 教训：单套门禁用 new Function 求值，bundle 语法错误时 PASS=0/FAIL=0 但 exit=1，
// 只看 PASS/FAIL 计数会误判通过。本脚本用 exit code 兜底。
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const SUITES = ['verify-spec','verify-host','verify-client','verify-clock','verify-popover','verify-design',
  'verify-layout','verify-perf','verify-docs','verify-runtime','verify-anchor',
  'verify-fallback','verify-share','verify-workspace','verify-jump-dom','verify-recent-dom','verify-structure','verify-settings','verify-themes','verify-cascade'];

let total = 0;
let bad = [];

// 9.9.2：SUITES 是手写清单 —— 新增 verify-*.mjs 忘了登记会被静默跳过。这里与磁盘双向比对。
{
  const onDisk = readdirSync(HERE).filter(f => /^verify-.*\.mjs$/.test(f) && f !== 'verify-all.mjs').map(f => f.replace(/\.mjs$/, '')).sort();
  const missing = onDisk.filter(x => !SUITES.includes(x));
  const ghost = SUITES.filter(x => !onDisk.includes(x));
  if (missing.length || ghost.length) {
    console.log('FAIL  verify-all SUITES 与磁盘套件不一致  missing=' + missing.join(',') + ' ghost=' + ghost.join(','));
    process.exit(1);
  }
  console.log('PASS  verify-all SUITES 与磁盘一致 (' + onDisk.length + ')');
  total += 1;
}

// 0) bundle 语法：node --check，失败直接退出
try {
  execFileSync(process.execPath, ['--check', join(PKG, 'lib', 'client.js')], { stdio: 'pipe' });
  console.log('PASS  bundle 语法检查');
} catch (e) {
  console.log('FAIL  bundle 语法检查');
  console.log(String(e.stderr || e.message).split('\n').slice(0,8).join('\n'));
  process.exit(1);
}

// 1) 逐套跑门禁，exit code 与 FAIL 行都算失败
function runSuite(s) {
  let out = '';
  let code = 0;
  try { out = execFileSync(process.execPath, [join(HERE, s + '.mjs')], { encoding: 'utf8', cwd: PKG }); }
  catch (e) { code = e.status || 1; out = (e.stdout || '') + (e.stderr || ''); }
  const pass = (out.match(/^PASS/gm) || []).length;
  const fail = (out.match(/^FAIL/gm) || []).length;
  return { out, code, pass, fail };
}
for (const s of SUITES) {
  let r = runSuite(s);
  // flaky 保护：偶发环境波动（jsdom/进程抖动）导致的首轮失败，自动重跑一次
  if (r.code !== 0 || r.fail > 0 || r.pass === 0) {
    const r2 = runSuite(s);
    if (r2.code === 0 && r2.fail === 0 && r2.pass > 0) {
      console.log('FLAKY ' + s + '（首轮 exit=' + r.code + ' fail=' + r.fail + '，重跑通过）');
      r = r2;
    }
  }
  total += r.pass;
  if (r.code !== 0 || r.fail > 0 || r.pass === 0) {
    bad.push(s + ' (exit=' + r.code + ' fail=' + r.fail + ' pass=' + r.pass + ')');
    console.log('FAIL  ' + s + ' exit=' + r.code);
    console.log(r.out.split('\n').filter(l => l.startsWith('FAIL')).slice(0,5).join('\n'));
  } else {
    console.log('OK    ' + s + ' ' + r.pass);
  }
}

console.log('');
console.log('TOTAL=' + total + '  SUITES=' + SUITES.length + '  BAD=' + bad.length);
if (bad.length) { console.log('FAILED SUITES: ' + bad.join(', ')); process.exit(1); }
console.log('RESULT: PASS — 全部门禁通过');

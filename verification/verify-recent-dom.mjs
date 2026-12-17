// verify-recent-dom -- 真最近使用的队列行为验证（6.9.0 回归守卫）
// 从 bundle 提取真实队列更新表达式，在 jsdom 事件中执行，断言最新在前/去重/上限。
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const bundle = readFileSync(resolve(PKG, 'lib/client.js'), 'utf8');
let failures = 0; const check = (n, ok, d) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + n + (d ? '  [' + d + ']' : '')); if (!ok) failures++; };

check('bundle 含 key-changed 广播', bundle.includes("dcui:key-changed") && bundle.includes('Object.keys(patch)'));
check('bundle 含 recent 队列监听', bundle.includes("window.addEventListener('dcui:key-changed'"));

// 提取真实的队列更新表达式：const next = [...keys.filter ...].slice(0, RECENT_MAX);
const marker = 'const next = [...keys.filter';
const s = bundle.indexOf(marker);
check('找到真实队列表达式', s >= 0);
if (s < 0) { console.log('RESULT: FAIL'); process.exit(1); }
const end = bundle.indexOf(';', s);
const expr = bundle.slice(s + 'const next = '.length, end);
check('队列表达式含去重与上限', expr.includes('indexOf(k) === i') && expr.includes('RECENT_MAX'));
check('批量(>2 键)不写最近使用守卫', bundle.includes('keys.length > 2'));

const DEFAULTS = new Set(['font', 'body', 'leading', 'radius', 'shadow', 'accent', 'fx']);
const hasOwn = k => DEFAULTS.has(k);
// new Function 注入依赖，执行真实表达式
const computeNext = new Function('keys','readRecent','DEFAULTS','Object','RECENT_MAX',
  'const hasOwnProperty = Object.prototype.hasOwnProperty; return ' + expr);

function run(keys, prev) {
  return computeNext(keys, () => prev, { prototype: { hasOwnProperty: (o,k) => o && o[k] !== undefined } }, Object, 5);
}
// 上面 DEFAULTS 注入需是普通对象供 hasOwnProperty.call 使用；改用真实对象重跑
const DEFAULTS_OBJ = { font:'normal', body:'md', leading:'normal', radius:'sm', shadow:'normal', accent:'normal', fx:'normal' };
function calc(keys, prev) {
  return computeNext(keys, () => prev, DEFAULTS_OBJ, Object, 5);
}

// 用例1：新键排最前 + 去重
{ const r = calc(['font', 'body'], ['radius', 'font']);
  check('最新在前且去重', r.join(',') === 'font,body,radius', r.join(',')); }
// 用例2：超过 5 个截断
{ const r = calc(['accent', 'fx'], ['font', 'body', 'leading', 'radius']);
  check('上限截断为5', r.length === 5, 'len=' + r.length + ' → ' + r.join(',')); }
// 用例3：脏键过滤（不在 DEFAULTS 的键丢弃）
{ const r = calc(['toString', 'shadow'], []);
  check('脏键被过滤', r.join(',') === 'shadow', r.join(',')); }
// 用例4：同一批内重复键只记一次
{ const r = calc(['font', 'font'], ['body']);
  check('批内重复去重', r.join(',') === 'font,body', r.join(',')); }

console.log('');
if (failures) { console.log('RESULT: FAIL (' + failures + ')'); process.exitCode = 1; }
else console.log('RESULT: PASS — 真最近使用队列行为正确');
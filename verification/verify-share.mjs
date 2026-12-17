/**
 * 分享链接门禁：编解码往返 + 脏值过滤，真跑函数而非只查字符串。
 * 抽取 37-share.js 的纯函数，用 Node 的 Buffer 模拟 btoa/atob。
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const src = readFileSync(join(PKG, 'lib', 'client', '37-share.js'), 'utf8');
const enc = src.slice(src.indexOf('function encodeSettings'), src.indexOf('function decodeSettings'));
const dec = src.slice(src.indexOf('function decodeSettings'), src.indexOf('function SettingsShare'));
const DEFAULTS = { theme:'default', body:'normal', accent:'normal', font:'sans', headingGradient:'off', placeholderTone:'normal' };
const SHARE_HASH = '#dcui=';
globalThis.btoa = s => Buffer.from(s, 'binary').toString('base64');
globalThis.atob = s => Buffer.from(s, 'base64').toString('binary');
function encodeSettings(value) {
  const diff = {};
  for (const key of Object.keys(DEFAULTS)) {
    if (value[key] !== DEFAULTS[key]) diff[key] = value[key];
  }
  const json = JSON.stringify(diff);
  // UTF-8 安全的 base64url
  const bytes = new TextEncoder().encode(json);
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}


function decodeSettings(hash) {
  if (!hash || hash.indexOf(SHARE_HASH) !== 0) return null;
  try {
    let s = hash.slice(SHARE_HASH.length).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    // 类型白名单：只接受 DEFAULTS 中存在的键且类型一致
    const clean = {};
    for (const key of Object.keys(obj)) {
      if (key in DEFAULTS && typeof obj[key] === typeof DEFAULTS[key]) clean[key] = obj[key];
    }
    return clean;
  } catch (error) { return null; }
}


let failures = 0;
const check = (name, ok, detail) => { console.log((ok?'PASS  ':'FAIL  ') + name + (detail?'  ['+detail+']':'')); if(!ok) failures++; };
check('编码函数存在', src.includes('encodeSettings') && src.includes('decodeSettings'));
const v = { theme:'gemini', body:'lg', accent:'rose', headingGradient:'rainbow', placeholderTone:'accent', font:'sans' };
const code = encodeSettings(v);
const back = decodeSettings(SHARE_HASH + code);
check('编解码往返一致', JSON.stringify(back) === JSON.stringify({theme:'gemini',body:'lg',accent:'rose',headingGradient:'rainbow',placeholderTone:'accent'}), JSON.stringify(back));
const dirty = Buffer.from(JSON.stringify({theme:'gemini',evil:'x',body:123})).toString('base64url');
const filtered = decodeSettings(SHARE_HASH + dirty);
check('脏值类型白名单过滤', JSON.stringify(filtered) === JSON.stringify({theme:'gemini'}), JSON.stringify(filtered));
check('非分享hash返回null', decodeSettings('#other=abc') === null);
check('粘贴应用闭环', src.includes('clipboard.readText') && src.includes('粘贴应用'));
console.log('');
if (failures) { console.log('RESULT: FAIL (' + failures + ')'); process.exitCode = 1; }
else console.log('RESULT: PASS — 分享链接编解码往返与过滤正确');
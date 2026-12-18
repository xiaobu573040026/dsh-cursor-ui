// verify-cascade -- 用真实 Chromium 计算 CSS 级联：把 assets 下全部 CSS 灌进一个合成 DOM 探针，
// 断言正文块（response）的 box-shadow 真的落在 computed value 上，而不是被某条 !important 压成 none。
// 为什么要有它：8.1.5 的误判（截图像素量化量到的是过程组卡片边框）说明静态断言看不出级联被压。
// 没有 Chrome 的环境打 PASS 跳过（不阻塞门禁），有 Chrome 就必须真算出描边。
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdtempSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else acc.push(p);
  }
  return acc;
}

const cssFiles = walk(join(PKG, 'assets')).filter(f => f.endsWith('.css')).sort();
const css = cssFiles.map(f => readFileSync(f, 'utf8')).join('\n');

const html = [
  '<!doctype html><html data-dcui-aurora-bg="1"><head><meta charset="utf-8"><style>',
  css,
  '</style></head><body>',
  '<div data-chat-flow id="flow">',
  '  <div data-chat-flow-kind="assistant-step" data-chat-group-part="response" id="resp">x</div>',
  '  <div data-chat-flow-kind="tool-call" id="tool">t</div>',
  '  <div data-variant="think" id="think">k</div>',
  '</div>',
  '<script>',
  'const g = id => getComputedStyle(document.getElementById(id));',
  'document.body.setAttribute("data-probe", JSON.stringify({',
  '  resp: g("resp").boxShadow, respBg: g("resp").backgroundColor,',
  '  tool: g("tool").boxShadow, think: g("think").boxShadow,',
  '  aurora: getComputedStyle(document.getElementById("flow"), "::before").backgroundImage.slice(0, 60),',
  '  auroraAfter: getComputedStyle(document.getElementById("flow"), "::after").backgroundImage.slice(0, 60),',
  '  auroraZ: getComputedStyle(document.getElementById("flow"), "::after").zIndex,',
  '}));',
  '</script></body></html>',
].join('\n');

const tmp = mkdtempSync(join(tmpdir(), 'dcui-cascade-'));
const htmlPath = join(tmp, 'probe.html');
writeFileSync(htmlPath, html);

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const chrome = CANDIDATES.find(p => existsSync(p));
if (!chrome) { console.log('PASS  级联探针跳过（本机无 Chrome/Edge）'); process.exit(0); }

let dom = '';
try {
  dom = execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox',
    '--user-data-dir=' + join(tmp, 'profile'), '--dump-dom', 'file:///' + htmlPath.replace(/\\/g, '/')],
    { encoding: 'utf8', timeout: 90000, stdio: ['ignore', 'pipe', 'pipe'] });
} catch (e) {
  console.log('FAIL  级联探针跑不起来: ' + String(e.message).split('\n')[0]);
  process.exit(1);
}

const m = dom.match(/data-probe="([^"]*)"/);
if (!m) { console.log('FAIL  探针没产出 data-probe'); process.exit(1); }
const probe = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));

const isBorder = v => typeof v === 'string' && v !== 'none' && v.includes('inset') && /rgba?\(/.test(v);

console.log('PASS  CSS 源 ' + cssFiles.length + ' 个文件');
if (isBorder(probe.resp)) console.log('PASS  正文块 response box-shadow 生效: ' + probe.resp);
else { console.log('FAIL  正文块 response box-shadow = ' + probe.resp); process.exitCode = 1; }
if (isBorder(probe.tool)) console.log('PASS  tool-call box-shadow 生效: ' + probe.tool);
else { console.log('FAIL  tool-call box-shadow = ' + probe.tool); process.exitCode = 1; }
if (isBorder(probe.think)) console.log('PASS  think box-shadow 生效: ' + probe.think);
else { console.log('FAIL  think box-shadow = ' + probe.think); process.exitCode = 1; }
if (probe.respBg && probe.respBg !== 'rgba(0, 0, 0, 0)') console.log('PASS  正文块底色: ' + probe.respBg);
else { console.log('FAIL  正文块底色缺失: ' + probe.respBg); process.exitCode = 1; }
if (typeof probe.aurora === 'string' && probe.aurora.includes('radial-gradient')) console.log('PASS  极光 ::before 渐变生效: ' + probe.aurora);
else { console.log('FAIL  极光 ::before background-image = ' + probe.aurora); process.exitCode = 1; }
// 8.3.0 · 极光 v3：::after 是横向流光带（linear-gradient），且必须在内容下方（z-index=-1），不覆盖文字。
if (typeof probe.auroraAfter === 'string' && probe.auroraAfter.includes('linear-gradient')) console.log('PASS  极光 ::after 横向流光生效: ' + probe.auroraAfter);
else { console.log('FAIL  极光 ::after background-image = ' + probe.auroraAfter); process.exitCode = 1; }
if (probe.auroraZ === '-1') console.log('PASS  极光 ::after 在内容下方 (z-index=-1，不覆盖文字)');
else { console.log('FAIL  极光 ::after z-index = ' + probe.auroraZ + '（应为 -1，不覆盖内容）'); process.exitCode = 1; }

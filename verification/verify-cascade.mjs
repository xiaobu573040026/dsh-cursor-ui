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
  '<!doctype html><html><head><meta charset="utf-8"><style>',
  css,
  '* { transition: none !important; }</style></head><body>',
  '<div data-chat-flow id="flow">',
  '  <div data-chat-flow-kind="assistant-step" data-chat-group-part="response" id="resp"><div data-slot="conversation.chat.node" style="display:contents"><div id="respInner">x</div></div></div>',
  '  <div data-chat-flow-kind="tool-call" id="tool">t</div>',
  '  <div data-variant="think" id="think">k</div>',
  '  <div data-chat-flow-kind="user" id="bubwrap"><div data-message-bubble id="bub">b</div></div>',
  '  <pre id="pre">x</pre>',
  '  <img id="im" alt="">',
  '</div>',
  '<script>',
  'const g = id => getComputedStyle(document.getElementById(id));',
  'const cv = () => { const cs = getComputedStyle(document.body); return { gap: cs.getPropertyValue("--dcui-card-gap").trim(), tint: cs.getPropertyValue("--dcui-card-tint").trim(), scale: cs.getPropertyValue("--dcui-card-radius-scale").trim(), stroke: cs.getPropertyValue("--dcui-card-stroke").trim() }; };',
  'const before = cv();',
  'document.documentElement.setAttribute("data-dcui-card-gap","tight");',
  'document.documentElement.setAttribute("data-dcui-card-tint","strong");',
  'document.documentElement.setAttribute("data-dcui-card-radius","lg");',
  'document.documentElement.setAttribute("data-dcui-card-stroke","strong");',
  'const after = cv();',
  'document.documentElement.removeAttribute("data-dcui-card-gap");',
  'document.documentElement.removeAttribute("data-dcui-card-tint");',
  'document.documentElement.removeAttribute("data-dcui-card-radius");',
  'document.documentElement.removeAttribute("data-dcui-card-stroke");',
  'document.documentElement.setAttribute("data-dcui-bubble-glow","1");',
  'document.documentElement.setAttribute("data-dcui-bubble-inset","1");',
  'document.documentElement.setAttribute("data-dcui-bubble-edge","1");',
  'const bubShadow = g("bub").boxShadow;',
  'document.documentElement.removeAttribute("data-dcui-bubble-glow");',
  'document.documentElement.removeAttribute("data-dcui-bubble-inset");',
  'document.documentElement.removeAttribute("data-dcui-bubble-edge");',
  'document.documentElement.setAttribute("data-dcui-code-shadow","1");',
  'document.documentElement.setAttribute("data-dcui-code-glow","1");',
  'const codeShadow = g("pre").boxShadow;',
  'document.documentElement.removeAttribute("data-dcui-code-shadow");',
  'document.documentElement.removeAttribute("data-dcui-code-glow");',
  'document.documentElement.setAttribute("data-dcui-img-shadow","1");',
  'document.documentElement.setAttribute("data-dcui-img-frame","1");',
  'const imgShadow = g("im").boxShadow;',
  'document.documentElement.removeAttribute("data-dcui-img-shadow");',
  'document.documentElement.removeAttribute("data-dcui-img-frame");',
  'document.body.setAttribute("data-probe", JSON.stringify({',
  '  resp: g("resp").boxShadow, respBg: g("resp").backgroundColor, respInner: g("respInner").boxShadow,',
  '  tool: g("tool").boxShadow, think: g("think").boxShadow,',
  '  varsBefore: before, varsAfter: after,',
  '  bubShadow, codeShadow, imgShadow,',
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
if (isBorder(probe.respInner)) console.log('PASS  response 内层白框 box-shadow 生效: ' + probe.respInner);
else { console.log('FAIL  response 内层白框 box-shadow = ' + probe.respInner); process.exitCode = 1; }
if (isBorder(probe.tool)) console.log('PASS  tool-call box-shadow 生效: ' + probe.tool);
else { console.log('FAIL  tool-call box-shadow = ' + probe.tool); process.exitCode = 1; }
if (isBorder(probe.think)) console.log('PASS  think box-shadow 生效: ' + probe.think);
else { console.log('FAIL  think box-shadow = ' + probe.think); process.exitCode = 1; }
if (probe.respBg && probe.respBg !== 'rgba(0, 0, 0, 0)') console.log('PASS  正文块底色: ' + probe.respBg);
else { console.log('FAIL  正文块底色缺失: ' + probe.respBg); process.exitCode = 1; }


// 9.9.8 审计：多开关同属性聚合在真级联里共存（bubble 3 / code 2 / img 2）
{
  const b = String(probe.bubShadow || '');
  const c = String(probe.codeShadow || '');
  const i = String(probe.imgShadow || '');
  const insetN = b.split('inset').length - 1;
  const okB = insetN >= 2 && /2px/.test(b);
  const okC = /4px/.test(c) && /14px/.test(c);
  const okI = /10px/.test(i) && /1px/.test(i);
  console.log((okB ? 'PASS' : 'FAIL') + '  bubble glow+inset+edge 三 shadow 共存（inset×' + insetN + '）: ' + b.slice(0, 160));
  console.log((okC ? 'PASS' : 'FAIL') + '  code shadow+glow 两 shadow 共存: ' + c.slice(0, 160));
  console.log((okI ? 'PASS' : 'FAIL') + '  img shadow+frame 两 shadow 共存: ' + i.slice(0, 160));
  if (!(okB && okC && okI)) process.exitCode = 1;
}

// 9.9.3：卡片层次 4 个档位变量必须真的在 body 上生效（:root,body 的默认值会压住 html 上的覆盖）
{
  const b = probe.varsBefore || {}; const a = probe.varsAfter || {};
  const okGap = b.gap === '8px' && a.gap === '4px';
  const okTint = b.tint === '5%' && a.tint === '13%';
  const okScale = b.scale === '1' && a.scale === '1.5';
  const okStroke = !!a.stroke && a.stroke !== b.stroke;
  console.log((okGap ? 'PASS' : 'FAIL') + '  cardGap 档位生效（tight 4px）: ' + b.gap + ' -> ' + a.gap);
  console.log((okTint ? 'PASS' : 'FAIL') + '  cardTint 档位生效（strong 13%）: ' + b.tint + ' -> ' + a.tint);
  console.log((okScale ? 'PASS' : 'FAIL') + '  cardRadius 档位生效（lg 1.5）: ' + b.scale + ' -> ' + a.scale);
  console.log((okStroke ? 'PASS' : 'FAIL') + '  cardStroke 档位生效（strong）: ' + b.stroke + ' -> ' + a.stroke);
  if (!(okGap && okTint && okScale && okStroke)) process.exitCode = 1;
}

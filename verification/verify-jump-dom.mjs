// verify-jump-dom -- 快速跳转联动的 DOM 级真实执行验证（6.6.0 回归守卫）
// 从 bundle 提取真实 jump 函数体，在 jsdom 中执行，断言事件广播与滚动条件。
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const bundle = readFileSync(resolve(PKG, 'lib/client.js'), 'utf8');
let failures = 0; const check = (n, ok, d) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + n + (d ? '  [' + d + ']' : '')); if (!ok) failures++; };

// 精确提取 jump 箭头函数体（从 const jump = title => { 到匹配的 };）
const marker = 'const jump = title => {';
const start = bundle.indexOf(marker);
check('bundle 含真实 jump 函数', start >= 0);
if (start < 0) { console.log('RESULT: FAIL'); process.exit(1); }
let i = start + marker.length, depth = 1;
while (i < bundle.length && depth > 0) {
  const ch = bundle[i];
  if (ch === '{') depth++; else if (ch === '}') depth--;
  i++;
}
const body = bundle.slice(start + marker.length, i - 1);
check('jump 函数体完整', body.includes('dcui:jump-to') && body.includes('scrollTo'));

function makePanel(hidden) {
  const dom = new JSDOM('<!doctype html><html><body><div class="dcui-pop"></div></body></html>');
  const { document, window } = dom.window;
  const panel = document.querySelector('.dcui-pop');
  for (const name of ['预设风格方案', '会话机制', '字体与配色']) {
    const g = document.createElement('div');
    g.className = 'dcui-group-title'; g.textContent = name;
    if (name === '会话机制' && hidden) { g.setAttribute('data-ws-cat', 'tools'); g.style.display = 'none'; }
    panel.appendChild(g);
  }
  let scrolled = -1;
  panel.scrollTo = o => { scrolled = o.top; };
  // jsdom 里 offsetTop 恒 0，手动赋值模拟真实布局
  const titles = panel.querySelectorAll('.dcui-group-title');
  Object.defineProperty(titles[0], 'offsetTop', { value: 200 });
  Object.defineProperty(panel, 'offsetTop', { value: 10 });
  let events = [];
  window.addEventListener('dcui:jump-to', e => events.push(e.detail.title));
  return { window, document, panel, titles, getScrolled: () => scrolled, getEvents: () => events };
}

function buildJump(env) {
  // 注入 jump 依赖：document / window / setActive / setTimeout / CustomEvent / panel
  return new Function('document','window','setActive','setTimeout','CustomEvent',
    'return (title) => {' + env.body + '}')(env.document, env.window, () => {}, (fn) => fn(), env.window.CustomEvent);
}

// 用例1：目标可见 → 广播事件 + 滚动到>0
{
  const env = makePanel(false);
  const jump = buildJump({ ...env, body });
  jump('预设风格方案');
  check('可见目标:广播事件', env.getEvents().join(',') === '预设风格方案', env.getEvents().join(','));
  check('可见目标:发生滚动', env.getScrolled() > 0, 'top=' + env.getScrolled());
}
// 用例2：目标隐藏 → 广播事件但不滚动（避免 offsetTop=0 的无意义滚动）
{
  const env = makePanel(true);
  const jump = buildJump({ ...env, body });
  jump('会话机制');
  check('隐藏目标:仍广播事件', env.getEvents().join(',') === '会话机制', env.getEvents().join(','));
  check('隐藏目标:不误滚动', env.getScrolled() === -1, 'top=' + env.getScrolled());
}
// ===== 6.8.0 分类聚焦：从 bundle 提取真实过滤表达式执行 =====
const shownLine = bundle.split('\n').find(l => l.trim().startsWith('const shown = scope ==='));
check('bundle 含聚焦过滤表达式', !!shownLine, shownLine ? shownLine.trim().slice(0, 70) : '未找到');
if (shownLine) {
  const expr = shownLine.trim().replace(/^const shown = /, '').replace(/;$/, '');
  const filter = new Function('groups', 'scope', 'return ' + expr);
  const groups = [
    { title: '样式方案', cat: 'style' },
    { title: '会话机制', cat: 'tools' },
    { title: '其他项', cat: 'other' },
    { title: '预设风格方案', cat: 'other' },
  ];
  const all = filter(groups, 'all');
  check('全部作用域:列出所有分组', all.length === 4, 'n=' + all.length);
  const styleShown = filter(groups, 'style').map(g => g.title);
  check('样式分类:只含本类+其他', styleShown.join(',') === '样式方案,其他项,预设风格方案', styleShown.join(','));
  const toolsShown = filter(groups, 'tools').map(g => g.title);
  check('工具分类:只含本类+其他', toolsShown.join(',') === '会话机制,其他项,预设风格方案', toolsShown.join(','));
}
// 分类 tab → scope 映射（主标签回 all）
const scopeExpr = /setScope\(tab && tab !== 'main' \? tab : 'all'\)/.test(bundle);
check('主标签映射回全部', scopeExpr);

console.log('');
if (failures) { console.log('RESULT: FAIL (' + failures + ')'); process.exitCode = 1; }
else console.log('RESULT: PASS — 快速跳转 DOM 行为正确');
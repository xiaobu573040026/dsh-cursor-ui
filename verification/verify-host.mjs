/**
 * 验证 Host 半部：不启动 DSH，直接调用 apply 并检查它推给 index 的注入表。
 * 断言项：
 *   1. head 里有一行 style，内容等于 assets/skin.css
 *   2. style 文本不含 '</style'（会提前闭合元素）
 *   3. 皮肤里的每个 '{' 都有配对（CSS 语法层的最低门槛）
 *   4. 有落盘宽度时，head 里多一行 script，且只写白名单键
 *   5. /api/state 路由确实注册了
 */
import { existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { readBaseCss, readComponentCss, readSkinCss } from './lib/skin.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apply } from '../lib/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

/** 假 Context：记录事件订阅与路由注册。 */
function fakeCtx() {
  const listeners = [];
  const routes = [];
  const logs = [];
  return {
    ctx: {
      logger: { info: m => logs.push(m), warn: m => logs.push(m) },
      on(event, handler) { listeners.push([event, handler]); },
      inject(deps, fn) { fn({ webServer: { register(row) { routes.push(row); return () => {}; } } }); },
    },
    listeners, routes, logs,
  };
}

const { ctx, listeners, routes } = fakeCtx();
apply(ctx);

// ── 1. 注入表 ────────────────────────────────────────────────────────
const table = [];
const injectHandler = listeners.find(([event]) => event === 'webserver/index-inject');
check('注册了 webserver/index-inject', !!injectHandler);
if (injectHandler) injectHandler[1](table);

const styleRow = table.find(row => row.kind === 'html' && String(row.html).includes('data-dcui-skin'));
check('注入了一行带 data-dcui-skin 标记的 head style', !!styleRow);
const injected = styleRow ? String(styleRow.html) : '';
// skin = host 会发送的完整样式（继承层 + 组件层），后续检查统一用它。
const skin = readSkinCss();
// 分层校验而不是整串相等：host 会在两层之间插一段分隔注释，
// 整串比较会把"分隔注释改了"误报成"样式没注入"。
const baseCss = readBaseCss();
const componentCss = readComponentCss();
check('注入内容包含继承层全文', injected.includes(baseCss),
  String(injected.length) + ' vs base ' + String(baseCss.length));
check('注入内容包含组件层全文', injected.includes(componentCss),
  String(injected.length) + ' vs component ' + String(componentCss.length));
check('样式内容自身不含 </style', !(baseCss + componentCss).toLowerCase().includes('</style'));

// ── 2. CSS 括号平衡 ─────────────────────────────────────────────────
const open = (skin.match(/\{/g) || []).length;
const close = (skin.match(/\}/g) || []).length;
check('CSS 花括号配对', open === close, open + '/' + close);

// ── 3. 宽度写回 ─────────────────────────────────────────────────────
const stateDir = join(PKG, '.state');
const stateFile = join(stateDir, 'skin.json');
const hadState = (() => { try { readFileSync(stateFile); return true; } catch { return false; } })();
let backup = null;
if (hadState) backup = readFileSync(stateFile, 'utf8');
mkdirSync(stateDir, { recursive: true });
writeFileSync(stateFile, JSON.stringify({
  skin: true,
  // 故意放一个含 </script> 的值：注入脚本必须把它转义，否则会提前闭合 <script> 元素
  widths: { 'dsh.layout.widths': '{"sidebar":300}</script><script>alert(1)</script>', 'dsh.conversation.contentWidth': '820', evil: '<script>' },
}), 'utf8');

const table2 = [];
injectHandler[1](table2);
const scriptRow = table2.find(row => row.kind === 'script' && row.placement === 'head');
check('有宽度时注入 head script', !!scriptRow);
check('script 只写白名单键', !!(scriptRow && scriptRow.text.includes('dsh.layout.widths') && !scriptRow.text.includes('evil')));
check('script 里 </script 被转义（防止提前闭合）', !!(scriptRow && !scriptRow.text.toLowerCase().includes('</script')));
check('转义使用 \\u003c 形式', !!(scriptRow && scriptRow.text.includes('\\u003c')));

if (backup === null) rmSync(stateFile, { force: true });
else writeFileSync(stateFile, backup, 'utf8');

// ── 4. 路由 ─────────────────────────────────────────────────────────
const stateRoute = routes.find(row => row.path === '/dsh-cursor-ui/api/state');
check('注册 /api/state 路由', !!stateRoute && typeof stateRoute.handler === 'function');
const revRoute = routes.find(row => row.path === '/dsh-cursor-ui/api/rev');
check('注册 /api/rev 路由（自动重载探针用）', !!revRoute && typeof revRoute.handler === 'function');
check('不再注入会覆盖窗口标题的脚本',
  !table2.some(row => row.kind === 'script' && String(row.text || '').includes('document.title')));
check('路由 kind 为 exact', !!stateRoute && stateRoute.kind === 'exact');
check('state 路由为 anonymous（页面 fetch 不带 Peer token）', !!stateRoute && stateRoute.auth === 'anonymous');
check('rev 路由为 anonymous', !!revRoute && revRoute.auth === 'anonymous');
const skinRoute = routes.find(row => row.path === '/dsh-cursor-ui/api/skin');
check('注册 /api/skin 路由（软替换用）', !!skinRoute && typeof skinRoute.handler === 'function');
check('skin 路由为 anonymous', !!skinRoute && skinRoute.auth === 'anonymous');
// 几何诊断通道：页面用 <img> 上报，同样必须匿名
const diagRoute = routes.find(row => row.path === '/dsh-cursor-ui/api/diag');
check('注册 /api/diag 路由（几何诊断）', !!diagRoute && typeof diagRoute.handler === 'function');
check('diag 路由为 anonymous', !!diagRoute && diagRoute.auth === 'anonymous');

// 宽度跨端口记忆的写入侧（R7 的闭环：没有它 state 里的 widths 永远是空）
const clientSrc = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
// host 半部已拆成多个文件，源码级断言必须看全部，否则"代码搬了个家"会被误报成"逻辑丢了"。
const hostSrc = (() => {
  const hostDir = join(PKG, 'lib', 'host');
  const parts = [readFileSync(join(PKG, 'lib', 'index.js'), 'utf8')];
  if (existsSync(hostDir)) {
    for (const name of readdirSync(hostDir).filter(n => n.endsWith('.js')).sort()) {
      parts.push(readFileSync(join(hostDir, name), 'utf8'));
    }
  }
  return parts.join('\n');
})();
check('client 采集宿主宽度键', clientSrc.includes('dsh.layout.widths'));
check('client 有宽度同步函数', clientSrc.includes('syncWidths'));
check('host 落盘前过滤未知状态字段', hostSrc.includes('STATE_KEYS'));

// ── 6.0.0：host 落盘白名单必须覆盖设置面板所有键（否则「点了没反应、刷新又变回去」）
const { STATE_KEYS } = await import('../lib/host/state.js');
const clientSrcHost = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
const dm = clientSrcHost.match(/const DEFAULTS = \{([\s\S]*?)\};/);
const defaultKeysHost = dm ? [...dm[1].matchAll(/(\w+)\s*:/g)].map(m => m[1]) : [];
const missingState = defaultKeysHost.filter(key => key !== 'widths' && !STATE_KEYS.has(key));
check('host 白名单覆盖所有设置键（DEFAULTS ⊆ STATE_KEYS）', defaultKeysHost.length > 0 && missingState.length === 0, missingState.join(','));

// A3 防错：host 状态白名单必须覆盖全部 DEFAULTS 键，且不得重复（手工维护易漏）
{
  const src = readFileSync(join(PKG, 'lib/host/state.js'), 'utf8');
  const m = src.match(/STATE_KEYS = new Set\(\[([^\]]+)\]\)/);
  const hostKeys = m ? [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]) : [];
  const c = readFileSync(join(PKG, 'lib/client/00-constants.js'), 'utf8');
  const def = c.slice(c.indexOf('const DEFAULTS'), c.indexOf('};', c.indexOf('const DEFAULTS')));
  const defKeys = [...def.matchAll(/^\s{2}(\w+):/gm)].map(x => x[1]);
  const missing = defKeys.filter(k => !hostKeys.includes(k));
  const dup = hostKeys.filter((k, i) => hostKeys.indexOf(k) !== i);
  // 7.64.0 反向门禁：每个 DEFAULTS 键都必须在 02-storage project() 里投影（防加键漏投影）
{
  const constJs = readFileSync(join(PKG, 'lib', 'client', '00-constants.js'), 'utf8');
  const storageJs = readFileSync(join(PKG, 'lib', 'client', '02-storage.js'), 'utf8');
  const keys = [...constJs.matchAll(/^\s{2}(\w+):/gm)].map(m => m[1]);
  const projected = new Set([...storageJs.matchAll(/value\.(\w+)/g)].map(m => m[1]));
  const unp = keys.filter(k => !projected.has(k));
  check('DEFAULTS 全键投影（无死键）', unp.length === 0, unp.join(', '));
}

check('白名单覆盖全部设置键', missing.length === 0 && defKeys.length > 0, '缺=' + missing.join(',') + ' defaults=' + defKeys.length);
  check('白名单无重复项', dup.length === 0, '重复=' + dup.join(','));
}

// 9.9.9：readBody 超限不 destroy socket —— 413 JSON 必须能送到客户端（真 Node http 往返）
{
  const { createServer } = await import('node:http');
  const { readBody, sendJson } = await import('../lib/host/http.js');
  const srv = createServer((req, res) => {
    readBody(req, 1024).then(raw => {
      if (raw === null) sendJson(res, 413, { ok: false, error: 'payload too large' });
      else sendJson(res, 200, { ok: true, size: raw.length });
    });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const port = srv.address().port;
  let big = null, small = null;
  try {
    const r = await fetch('http://127.0.0.1:' + port + '/', { method: 'POST', body: 'x'.repeat(4096) });
    big = { status: r.status, text: await r.text() };
    const r2 = await fetch('http://127.0.0.1:' + port + '/', { method: 'POST', body: 'hello' });
    small = { status: r2.status, text: await r2.text() };
  } catch (e) { big = { status: 0, text: String(e) }; }
  srv.close();
  check('readBody 超限：客户端能收到 413 JSON（不是连接重置）', !!big && big.status === 413 && big.text.includes('payload too large'), big ? big.status + ' ' + String(big.text).slice(0, 60) : 'null');
  check('readBody 未超限：正常 200 且 body 长度对', !!small && small.status === 200 && small.text.includes('"size":5'), small ? small.status + ' ' + String(small.text).slice(0, 60) : 'null');
}

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — Host 半部注入链路与持久化契约成立');
}

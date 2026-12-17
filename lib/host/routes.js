/**
 * 四条 Web 路由。全部 auth: 'anonymous'。
 *
 * 为什么必须 anonymous：宿主 WebRoute 默认 policy 是 required，
 * 页面里的 fetch 不带 Peer token 会被 401 挡掉；而 client 侧是 .catch 静默，
 * 表现为"探针完全没反应"，从外部看和"样式没变"一模一样。这类失败查过一次就够了。
 *
 *   GET  /api/rev    -> { ok, rev }         样式版本号（所有 css 的 mtime 最大值）
 *   GET  /api/skin   -> text/css            完整样式（继承层 + 组件层）
 *   GET  /api/diag   -> image/gif           页面侧 <img> 上报几何，写 .state/diag.json
 *   GET  /api/state  -> { ok, state }       读设置
 *   POST /api/state  -> { ok, state }       浅合并写设置
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { GIF_1X1, API, DIAG_FILE, MAX_STATE_BYTES, STATE_DIR } from './paths.js';
import { mergeState, readState } from './state.js';
import { readSkin, skinStamp } from './skin.js';
import { readBody, sendJson } from './http.js';

export function registerRoutes(ctx, wctx) {
  const webServer = wctx.webServer;
  if (typeof webServer?.register !== 'function') {
    ctx.logger?.warn?.('[dsh-cursor-ui] webServer.register 不可用，设置持久化停用');
    return;
  }

  webServer.register({
    kind: 'exact',
    path: API + '/rev',
    auth: 'anonymous',
    handler: (req, res) => {
      sendJson(res, 200, { ok: true, rev: skinStamp() });
    },
  });

  // 皮肤的独立路由：client 侧用它做"无重载软替换"。
  // 没有这条路由，改样式就只能靠页面重载 —— 而重载由宿主控制，插件不该依赖它。
  webServer.register({
    kind: 'exact',
    path: API + '/skin',
    auth: 'anonymous',
    handler: (req, res) => {
      const skin = readSkin(ctx);
      res.statusCode = 200;
      res.setHeader('content-type', 'text/css; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      res.end(skin);
    },
  });

  // 诊断通道：页面侧用 <img> 把几何信息带过来（img-src 通常放行，connect-src 常被 CSP 拦）。
  // 只写 .state/diag.json，不参与任何功能逻辑；请求失败对插件零影响。
  webServer.register({
    kind: 'exact',
    path: API + '/diag',
    auth: 'anonymous',
    handler: (req, res) => {
      try {
        const url = new URL(String(req.url || ''), 'http://localhost');
        const raw = url.searchParams.get('d');
        if (raw) {
          const data = JSON.parse(raw);
          mkdirSync(STATE_DIR, { recursive: true });
          writeFileSync(DIAG_FILE, JSON.stringify({ at: Date.now(), data }, null, 2), 'utf8');
        }
      } catch { /* 诊断失败绝不影响主流程 */ }
      res.statusCode = 200;
      res.setHeader('content-type', 'image/gif');
      res.setHeader('cache-control', 'no-store');
      res.end(GIF_1X1);
    },
  });

  webServer.register({
    kind: 'exact',
    path: API + '/state',
    auth: 'anonymous',
    handler: async (req, res) => {
      try {
        if (req.method === 'GET') {
          sendJson(res, 200, { ok: true, state: await readState() });
          return;
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'use GET or POST' });
          return;
        }
        const raw = await readBody(req, MAX_STATE_BYTES);
        if (raw === null) {
          sendJson(res, 413, { ok: false, error: 'payload too large' });
          return;
        }
        let patch;
        try {
          patch = JSON.parse(raw);
        } catch {
          sendJson(res, 400, { ok: false, error: 'invalid json' });
          return;
        }
        if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
          sendJson(res, 400, { ok: false, error: 'invalid state' });
          return;
        }
        const next = await mergeState(patch);
        sendJson(res, 200, { ok: true, state: next });
      } catch (error) {
        ctx.logger?.warn?.('[dsh-cursor-ui] state io failed: ' + (error && error.message));
        sendJson(res, 500, { ok: false, error: 'state io failed' });
      }
    },
  });

  ctx.logger?.info?.('[dsh-cursor-ui] 皮肤已并入 index head 注入；设置接口 ' + API + '/state');
}

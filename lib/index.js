/**
 * dsh-cursor-ui -- Host half.
 *
 * 职责只有三件事：
 *   1. 在 index.html 的 head 里注入首帧样式（页面打开那一刻就是最终样式，不闪）；
 *   2. 把存盘的宽度写回 localStorage（先于宿主 layout store 构造）；
 *   3. 提供 /api/rev、/api/skin、/api/diag、/api/state 四条路由。
 *
 * 具体实现在 lib/host/ 下按职责分文件：
 *   paths.js    所有路径与常量
 *   skin.js     读样式（继承层 + 多文件组件层）与版本号
 *   state.js    设置持久化与白名单
 *   inject.js   head 注入内容构造
 *   http.js     裸 req/res 工具
 *   routes.js   四条路由
 *
 * 这个文件保持"只做组装"，是因为插件出问题时最先看的就是入口 ——
 * 入口里只应该看到"谁在什么时候被调用"，而不是具体逻辑。
 */
import { buildInjection } from './host/inject.js';
import { registerRoutes } from './host/routes.js';

export const name = 'dsh-cursor-ui';

export function apply(ctx) {
  // 首帧样式与宽度写回，都在 index 渲染时按请求表推入。
  ctx.on('webserver/index-inject', table => {
    buildInjection(table, ctx);
  });

  // 设置读写与样式路由。
  ctx.inject(['webServer'], wctx => {
    registerRoutes(ctx, wctx);
  });
}

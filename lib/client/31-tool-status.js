// 31-tool-status -- 工具调用状态色（老插件 V4 档机制的 JS 侧）

/**
 * 老插件（dsh-cursor-ui 2.x）V4 档的状态色机制：
 *   - 只读扫描 [data-chat-flow-kind="tool-call"] [class*="callRow"]
 *   - 给行打 data-dcui-tool-status = ok | error | warn | running
 *   - CSS（skin-base.css 里已搬的 V4 档规则）负责上色 + 左侧 2px 状态条
 *
 * 判定顺序（与老插件一致，按可信度）：
 *   ① 宿主 data-state=running（权威信号）
 *   ② 退出码：退出码 0 = ok，非 0 = error
 *   ③ 关键词兜底：失败/报错/异常/failed/non-zero → error；警告/超时/warn/timeout → warn；成功/完成/success/done → ok
 *
 * 只在「预设自定义」（html 没有 data-dcui-theme）时生效 —— 那套状态色 CSS 是
 * html:not([data-dcui-theme]) 限定的。
 *
 * 5.7.0：事件驱动（MutationObserver + rAF 合并），不再用固定节流轮询。
 */
function startToolStatus() {
  const ATTR = 'data-dcui-tool-status';
  const SCOPE = '[data-chat-flow-kind="tool-call"] [class*="callRow"]';
  let frame = 0;
  let timer = 0;
  let mo = null;

  const scan = () => {
    if (document.documentElement.hasAttribute('data-dcui-theme')) {
      // 模板档不生效：清掉可能残留的属性
      for (const n of document.querySelectorAll('[' + ATTR + ']')) n.removeAttribute(ATTR);
      return;
    }
    const rows = document.querySelectorAll(SCOPE);
    for (const row of rows) {
      const text = (row.textContent || '').toLowerCase();
      let status = '';
      const holder = row.closest('[data-state]') || row.closest('[data-chat-flow-kind]') || row.closest('[data-chat-anchor-key]');
      const liveState = holder ? (holder.getAttribute('data-state') || '') : '';
      if (liveState === 'running') status = 'running';
      else {
        const exitM = text.match(/退出码\s*[:：]?\s*(-?\d+)/) || text.match(/exit\s*code\s*[:：]?\s*(-?\d+)/);
        if (exitM) status = Number(exitM[1]) === 0 ? 'ok' : 'error';
        else if (/失败|报错|异常|failed|non-zero/.test(text)) status = 'error';
        else if (/警告|超时|warn|timeout/.test(text)) status = 'warn';
        else if (/成功|完成|success|done/.test(text)) status = 'ok';
      }
      if (status) {
        if (row.getAttribute(ATTR) !== status) row.setAttribute(ATTR, status);
      } else if (row.hasAttribute(ATTR)) {
        row.removeAttribute(ATTR);
      }
    }
  };

  // 8.1.8 · 同上：120ms 节流，避免流式输出时每帧全量扫 tool-call 行。
  const schedule = () => {
    if (timer) return;
    timer = setTimeout(() => { timer = 0; scan(); }, 120);
  };

  scan();

  const root = document.querySelector('[data-chat-flow]') || document.body;
  if (typeof MutationObserver === 'function' && root) {
    mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state'] });
  }

  return () => {
    if (timer) clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    if (mo) mo.disconnect();
    for (const n of document.querySelectorAll('[' + ATTR + ']')) n.removeAttribute(ATTR);
  };
}

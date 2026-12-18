// 38-think-auto -- 思考流自动展示（auto-reveal streaming reasoning）
//
// 套用业界成熟模式（ChatGPT / Claude / Cursor / Nuxt UI ChatReasoning / TanStack AI 的
// reasoning 展示通用做法）：
//   1. 流式生成（data-state="running"）时自动展开思考块，让用户看到思考过程
//   2. 生成结束（data-state 不再是 running）后自动折叠，只留摘要
//   3. 用户一旦手动点过该块 → 该块归用户，程序不再自动改（sticky override / user intent wins）
//   4. 跟随滚动只在用户位于底部时生效（pinned-to-bottom），用户上滚阅读时不抢滚动条
//   5. 尊重 prefers-reduced-motion（不平滑滚动）
//   6. MutationObserver + rAF 合并（35-busy / 31-tool-status 同款），不做固定轮询
//   7. 设置开关：thinkAuto（on / off），投影为 html[data-dcui-think-auto="on|off"]

const THINK_ROOT = '[data-variant="think"]';
const THINK_ROW = '[data-disclosure-row]';
const THINK_SCROLLER = '[data-conversation-scroll]';

function startThinkAuto() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  // 用 window.MutationObserver 而不是裸全局：bundle 由 new Function 注入参数，
  // 测试环境（verify-popover）只注入了 window/document 等，裸 MutationObserver 会是 undefined。
  if (typeof window.MutationObserver !== 'function' || !document.body) return () => {};
  if (window.__dcuiThinkAutoStarted) return () => {};
  window.__dcuiThinkAutoStarted = true;

  const userOwned = new WeakSet();   // 用户手动点过 → 程序不再动
  const autoOpened = new WeakSet();  // 程序自动展开过 → 结束后自动折叠
  let frame = 0;
  let mo = null;
  let pinned = true;
  let programClick = false;

  const enabled = () => document.documentElement.getAttribute('data-dcui-think-auto') === 'on';
  // 7.21.0：完成后自动折叠开关（默认 on；off = 保持展开，看完思考再手动收起）
  const foldEnabled = () => document.documentElement.getAttribute('data-dcui-think-auto-fold') !== 'off';

  const rowOf = root => root.querySelector(THINK_ROW);
  const isOpen = root => {
    const row = rowOf(root);
    if (row) {
      const a = row.getAttribute('aria-expanded');
      if (a === 'true') return true;
      if (a === 'false') return false;
    }
    return root.hasAttribute('data-expanded');
  };
  const toggle = root => {
    const row = rowOf(root);
    if (!row) return false;
    programClick = true;
    try { row.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
    finally { programClick = false; }
    return true;
  };

  // 用户真实点击（不是程序 dispatch 的）→ 该块归用户，之后不再自动改。
  const onUserClick = event => {
    if (programClick) return;
    const t = event.target;
    const row = t && t.closest ? t.closest(THINK_ROW) : null;
    const root = row && row.closest ? row.closest(THINK_ROOT) : null;
    if (root) userOwned.add(root);
  };
  document.addEventListener('click', onUserClick, true);

  // 跟随滚动：只在用户位于底部时（pinned-to-bottom）；用户上滚后不抢滚动条。
  const onScroll = event => {
    const sc = event.target;
    if (!sc || !sc.matches || !sc.matches(THINK_SCROLLER)) return;
    pinned = (sc.scrollHeight - sc.scrollTop - sc.clientHeight) <= 40;
  };
  document.addEventListener('scroll', onScroll, true);

  const followBottom = () => {
    if (!pinned) return;
    const sc = document.querySelector(THINK_SCROLLER);
    if (!sc || typeof sc.scrollTo !== 'function') return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { sc.scrollTo({ top: sc.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }); } catch (error) { /* 无滚动能力 */ }
  };

  const sweep = () => {
    if (!enabled()) return;
    if (document.documentElement.getAttribute('data-dcui-hide-think') === '1') return; // 隐藏思考块优先
    const roots = document.querySelectorAll(THINK_ROOT);
    let changed = false;
    for (const root of roots) {
      if (userOwned.has(root)) continue;
      const state = root.getAttribute('data-state') || '';
      const open = isOpen(root);
      if (state === 'running' && !open) {
        if (toggle(root)) { autoOpened.add(root); changed = true; }
      } else if (state !== 'running' && open && autoOpened.has(root)) {
        if (foldEnabled() && toggle(root)) { autoOpened.delete(root); changed = true; }
      }
    }
    if (changed) followBottom();
  };

  // 8.1.8 · 120ms 节流：原来每帧（每个 token/状态变化）全量扫 THINK_ROOT。
  let schedTimer = 0;
  const schedule = () => {
    if (schedTimer) return;
    schedTimer = setTimeout(() => { schedTimer = 0; sweep(); }, 120);
  };

  sweep();
  mo = new window.MutationObserver(schedule);
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state', 'aria-expanded', 'data-expanded'] });

  return () => {
    if (schedTimer) clearTimeout(schedTimer);
    if (frame) cancelAnimationFrame(frame);
    if (mo) mo.disconnect();
    document.removeEventListener('click', onUserClick, true);
    document.removeEventListener('scroll', onScroll, true);
    window.__dcuiThinkAutoStarted = false;
  };
}

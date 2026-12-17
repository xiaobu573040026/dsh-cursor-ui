// 39-step-auto -- 过程组自动展开（与 38-think-auto 同一套成熟模式）
//
// 过程组 [data-step-process] 里有 running 的子项（工具/思考）时自动展开，
// 全部完成后自动折叠；用户手动点过该组 → 该组归用户（sticky override）。
// 开关 stepAuto（off / on，默认 off）投影为 html[data-dcui-step-auto="on|off"]。

const STEP_ROOT = '[data-step-process]';
const STEP_BTN = 'button[data-process-activity]';

function startStepAuto() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  if (typeof window.MutationObserver !== 'function' || !document.body) return () => {};
  if (window.__dcuiStepAutoStarted) return () => {};
  window.__dcuiStepAutoStarted = true;

  const userOwned = new WeakSet();
  const autoOpened = new WeakSet();
  let frame = 0;
  let mo = null;
  let programClick = false;

  const enabled = () => document.documentElement.getAttribute('data-dcui-step-auto') === 'on';

  const btnOf = root => root.querySelector(STEP_BTN);
  const isOpen = root => { const b = btnOf(root); return !!b && b.getAttribute('aria-expanded') === 'true'; };
  const toggle = root => {
    const b = btnOf(root);
    if (!b) return false;
    programClick = true;
    try { b.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
    finally { programClick = false; }
    return true;
  };

  // 用户真实点击（不是程序 dispatch 的）→ 该组归用户，之后不再自动改。
  const onUserClick = event => {
    if (programClick) return;
    const t = event.target;
    const b = t && t.closest ? t.closest(STEP_BTN) : null;
    const root = b && b.closest ? b.closest(STEP_ROOT) : null;
    if (root) userOwned.add(root);
  };
  document.addEventListener('click', onUserClick, true);

  const sweep = () => {
    if (!enabled()) return;
    for (const root of document.querySelectorAll(STEP_ROOT)) {
      if (userOwned.has(root)) continue;
      const running = root.querySelector('[data-state="running"]');
      const open = isOpen(root);
      if (running && !open) {
        if (toggle(root)) autoOpened.add(root);
      } else if (!running && open && autoOpened.has(root)) {
        if (toggle(root)) autoOpened.delete(root);
      }
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; sweep(); });
  };

  sweep();
  mo = new window.MutationObserver(schedule);
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state', 'aria-expanded'] });

  return () => {
    if (frame) cancelAnimationFrame(frame);
    if (mo) mo.disconnect();
    document.removeEventListener('click', onUserClick, true);
    window.__dcuiStepAutoStarted = false;
  };
}

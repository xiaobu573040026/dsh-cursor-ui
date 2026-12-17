// 42-group-memo -- 过程组折叠状态记忆（跨会话 / 跨刷新保留用户的展开·折叠选择）
//
// 机制：
//   1. 用户手动点过程组头 → 记下 groupKey → 'open' / 'closed' 写 localStorage dsh-cursor-ui:groupmemo
//   2. 之后渲染出同 groupKey 的组，状态与记忆不符 → 自动点一下恢复
//   3. 组内有 running 子项时不覆盖（stepAuto 优先）
//   4. 设置 groupMemo（off / on，默认 off），投影 html[data-dcui-group-memo="on|off"]

const GROUP_MEMO_KEY = 'dsh-cursor-ui:groupmemo';
const GROUP_ROOT_SEL = '[data-step-process]';
const GROUP_BTN_SEL = 'button[data-process-activity]';

function readGroupMemo() {
  try {
    const o = JSON.parse(localStorage.getItem(GROUP_MEMO_KEY) || '{}');
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (error) { return {}; }
}

function writeGroupMemo(o) {
  try { localStorage.setItem(GROUP_MEMO_KEY, JSON.stringify(o)); } catch (error) { /* 隐私模式 */ }
}

function startGroupMemo() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  if (typeof window.MutationObserver !== 'function' || !document.body) return () => {};
  if (window.__dcuiGroupMemoStarted) return () => {};
  window.__dcuiGroupMemoStarted = true;

  let frame = 0;
  let mo = null;
  let programClick = false;

  const enabled = () => document.documentElement.getAttribute('data-dcui-group-memo') === 'on';

  const keyOf = el => {
    const root = el.closest(GROUP_ROOT_SEL);
    if (!root) return '';
    return root.getAttribute('data-chat-group-key') || root.getAttribute('data-chat-flow-key') || root.getAttribute('data-chat-anchor-key') || '';
  };

  // 用户点击（非程序触发）→ 记下点击后的状态（React 会在 click 后切 aria-expanded，setTimeout 0 再读）
  const onClick = event => {
    if (programClick || !enabled()) return;
    const t = event.target;
    const btn = t && t.closest ? t.closest(GROUP_BTN_SEL) : null;
    if (!btn) return;
    const key = keyOf(btn);
    if (!key) return;
    setTimeout(() => {
      const memo = readGroupMemo();
      memo[key] = btn.getAttribute('aria-expanded') === 'true' ? 'open' : 'closed';
      writeGroupMemo(memo);
    }, 0);
  };
  document.addEventListener('click', onClick, true);

  const sweep = () => {
    if (!enabled()) return;
    const memo = readGroupMemo();
    if (!Object.keys(memo).length) return;
    for (const root of document.querySelectorAll(GROUP_ROOT_SEL)) {
      const key = root.getAttribute('data-chat-group-key') || root.getAttribute('data-chat-flow-key') || root.getAttribute('data-chat-anchor-key') || '';
      if (!key) continue;
      const want = memo[key];
      if (want !== 'open' && want !== 'closed') continue;
      if (root.querySelector('[data-state="running"]')) continue; // 运行中不覆盖（stepAuto 优先）
      const btn = root.querySelector(GROUP_BTN_SEL);
      if (!btn) continue;
      const open = btn.getAttribute('aria-expanded') === 'true';
      if ((want === 'open') === open) continue;
      programClick = true;
      try { btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
      finally { programClick = false; }
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = setTimeout(() => { frame = 0; sweep(); }, 16);
  };

  sweep();
  const MO = (typeof window.MutationObserver === 'function') ? window.MutationObserver
    : (typeof MutationObserver === 'function' ? MutationObserver : null);
  if (MO && document.body) {
    mo = new MO(schedule);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] });
  }

  return () => {
    if (frame) clearTimeout(frame);
    if (mo) mo.disconnect();
    document.removeEventListener('click', onClick, true);
    window.__dcuiGroupMemoStarted = false;
  };
}

// 47-scroll-memo -- 面板滚动位置记忆：重开设置面板回到上次读到的位置
// 注意与 48-panel-tabs 的「切 tab 回顶」不冲突：那是 tab 行为（有意设计），
// 这里只在面板节点重新挂载时恢复一次；面板存续期间的滚动才写入记忆。

const SCROLL_MEMO_KEY = 'dsh-cursor-ui:scrollmemo';

function startScrollMemo() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const MO = typeof window.MutationObserver === 'function' ? window.MutationObserver
    : (typeof MutationObserver === 'function' ? MutationObserver : null);
  if (!MO || !document.body) return;
  if (window.__dcuiScrollMemoStarted) return;
  window.__dcuiScrollMemoStarted = true;

  const enabled = () => document.documentElement.getAttribute('data-dcui-scroll-memo') === 'on';
  let watched = null;
  let queued = 0;

  const save = () => {
    queued = 0;
    const panel = watched;
    if (!panel || !enabled()) return;
    try { localStorage.setItem(SCROLL_MEMO_KEY, JSON.stringify({ top: panel.scrollTop || 0 })); } catch (error) { /* 隐私模式 */ }
  };

  const attach = () => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel || panel === watched) return;
    watched = panel;
    if (enabled()) {
      // 新面板出现：延迟一拍等布局稳定后恢复（切 tab 的回顶由 48 自己负责，互不覆盖）
      setTimeout(() => {
        let memo = null;
        try { memo = JSON.parse(localStorage.getItem(SCROLL_MEMO_KEY) || 'null'); } catch (error) { memo = null; }
        if (memo && memo.top > 0 && document.querySelector('.dcui-pop') === panel) panel.scrollTop = memo.top;
      }, 80);
    }
    panel.addEventListener('scroll', () => { if (enabled() && !queued) queued = setTimeout(save, 200); });
  };

  const mo = new MO(attach);
  mo.observe(document.body, { childList: true, subtree: true });
  attach();
}

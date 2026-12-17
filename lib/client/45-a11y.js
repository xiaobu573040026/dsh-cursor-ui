// 45-a11y -- 面板可访问名回填（row 的标题 span 文本 → 控件 aria-label）
// 背景：Switch/Select 组件支持 label→aria-label，但 243 个手写 .dcui-row 调用
// 绝大多数只在行内放了一个视觉 <span> 标题，读屏无法把开关和名称关联。
// 逐调用补 label 要改 8 个模块（多数已顶 250 行预算）；这里统一在渲染后回填，
// 一次覆盖存量与增量 —— 同 SettingsNav 的死代码复活思路（A-CURSORUI-22）。

function startA11y() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const MO = typeof window.MutationObserver === 'function' ? window.MutationObserver
    : (typeof MutationObserver === 'function' ? MutationObserver : null);
  if (!MO || !document.body) return;
  if (window.__dcuiA11yStarted) return;
  window.__dcuiA11yStarted = true;

  const fill = () => {
    fillScheduled = 0;
    const rows = document.querySelectorAll('.dcui-row');
    for (const row of rows) {
      const ctrls = row.querySelectorAll('button[role="switch"], select, input:not([type="checkbox"])');
      if (!ctrls.length) continue;
      const title = row.querySelector('span');
      const text = title ? (title.textContent || '').trim() : '';
      if (!text) continue;
      for (const el of ctrls) {
        if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', text);
      }
    }
  };
  let fillScheduled = 0;
  const schedule = () => { if (!fillScheduled) fillScheduled = setTimeout(fill, 60); };
  // 面板是 createPortal 到 body 的动态节点；观察 body 子树，防抖批量回填。
  const mo = new MO(schedule);
  mo.observe(document.body, { childList: true, subtree: true });
  // 首帧兜底：面板可能在本模块加载前已渲染。
  schedule();
}

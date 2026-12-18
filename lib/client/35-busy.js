// 35-busy -- 运行态检测：把「宿主正在生成」投影成 html[data-dcui-busy="1"]

/**
 * 信号来源：宿主在会话流里用 [data-state="running"] 标记正在进行的块。
 *
 * 5.7.0：从 800ms 轮询改为 MutationObserver 驱动（rAF 合并），
 * 只在 data-state 变化时扫一次；5s 低频兜底防止观察器失效。
 */
function startBusyWatch() {
  const node = document.documentElement;
  let last = null;
  let frame = 0;

  const sweep = () => {
    const running = document.querySelector('[data-chat-flow] [data-state="running"]');
    const next = running ? '1' : '0';
    if (next === last) return;
    last = next;
    if (next === '1') node.setAttribute('data-dcui-busy', '1');
    else node.removeAttribute('data-dcui-busy');
  };

  // 8.1.8 · 120ms 节流（流式输出时每帧状态变化都触发）。
  let schedTimer = 0;
  const schedule = () => {
    if (schedTimer) return;
    schedTimer = setTimeout(() => { schedTimer = 0; sweep(); }, 120);
  };

  sweep();
  const timer = window.setInterval(sweep, 5000);
  let mo = null;
  if (typeof MutationObserver === 'function' && document.body) {
    mo = new MutationObserver(schedule);
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-state'],
    });
  }

  return () => {
    window.clearInterval(timer);
    if (schedTimer) clearTimeout(schedTimer);
    if (frame) cancelAnimationFrame(frame);
    if (mo) mo.disconnect();
    node.removeAttribute('data-dcui-busy');
  };
}

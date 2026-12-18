// 03-offscreen -- offscreen rows get a skip-render marker

/**
 * 5.7.0：2s 轮询 attach 改为 MutationObserver 驱动 ——
 * 只在有新行进入 flow 时才扫 [data-chat-anchor-key]。
 */
function startOffscreen() {
      if (typeof IntersectionObserver !== 'function') return () => {};
      const io = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.removeAttribute('data-dcui-far');
          else entry.target.setAttribute('data-dcui-far', '1');
        }
      }, { rootMargin: '2000px 0px 2000px 0px' });
      const seen = new WeakSet();
      let frame = 0;
      let timer = 0;
      const attach = () => {
        for (const el of document.querySelectorAll('[data-chat-anchor-key]')) {
          if (seen.has(el)) continue;
          seen.add(el);
          io.observe(el);
        }
      };
      // 8.1.8 · 流式输出时每 token 都会触发 childList mutation —— 原来每帧全量
      // querySelectorAll('[data-chat-anchor-key]') 一次。改 120ms 节流（视觉无感）。
      const schedule = () => {
        if (timer) return;
        timer = setTimeout(() => { timer = 0; attach(); }, 120);
      };
      attach();
      let mo = null;
      const root = document.querySelector('[data-chat-flow]') || document.body;
      if (typeof MutationObserver === 'function' && root) {
        mo = new MutationObserver(schedule);
        mo.observe(root, { childList: true, subtree: true });
      }
      return () => {
        if (timer) clearTimeout(timer);
        if (frame) cancelAnimationFrame(frame);
        if (mo) mo.disconnect();
        io.disconnect();
      };
    }

    /**
     * 先用本地值渲染（零等待），再用 Host 权威值覆盖（跨端口）。
     *
     * 注意：这里**故意不调用 project()**。
     *
     * 原来在函数内部 project(remote)，而这是个异步函数 —— 于是出现竞态：
     *   1. 挂载，fetch 发出
     *   2. 用户点开关 -> update -> saveSettings -> project(新值)，属性正确
     *   3. fetch 返回旧值 -> 函数内部 project(旧值) -> 把刚设的属性覆盖回去
     * 调用方的 touched 只拦住了 setValue，拦不住 project ——
     * 表现就是"点了开关，样式闪一下又变回去"，也就是"控制与实际不同步"。
     *
     * 现在 project 完全交给调用方：只有确认没有被用户改动过，才应用远端值。
     */
    async function loadSettings() {
      const local = readLocal();
      try {
        const response = await fetch(API, { headers: { accept: 'application/json' } });
        if (!response.ok) return local;
        const payload = await response.json();
        const remote = merge(local, payload && payload.state);
        writeLocal(remote);
        return remote;
      } catch (error) {
        return local;
      }
    }

    async function saveSettings(patch) {
      const next = merge(readLocal(), patch);
      writeLocal(next);
      project(next);
      // widths 不是设置键（它来自宿主原生拖拽），单独旁路带上
      const body = Object.assign({}, next);
      if (patch && patch.widths && typeof patch.widths === 'object') body.widths = patch.widths;
      try {
        await fetch(API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      } catch (error) { /* 离线也要能改，下次上线再同步 */ }
    }

    // ── 图标：16px 线性，stroke 走 currentColor ───────────────────────

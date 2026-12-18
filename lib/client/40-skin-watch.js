// 40-skin-watch -- hot style replacement (singleton, never cleaned up)

const SKIN_SEL = 'style[data-dcui-skin]';
    // 样式监听的自检状态：通过 /api/diag 上报，用来确认它到底有没有在跑
    const watchState = {
      started: false, ticks: 0, revOk: 0, revFail: 0, applied: 0,
      styleFound: false, lastRev: null,
      styleCreated: null, styleCount: -1, styleInHead: null, styleLen: -1, styleHasProbe: null, sheetRules: -1,
    };
    // 注意：单例守卫在 50-entry 里用 window.__dcui* 实现，这里不再保留模块级标志。
    function startSkinWatch() {
      window.__dcuiWatchState = watchState; // 供诊断面板读取真实运行状态
      let rev = null;
      // 8.1.7 · SSR 首帧注入没发生时（style[data-dcui-skin] 不存在）的自愈节流：
      // 没有它，rev 首次拿到后就再也不拉 /api/skin，页面永久裸奔（diag: applied=0 sheetRules=-1）。
      let lastMissingFetch = 0;
      const applyCss = css => {
        if (typeof css !== 'string' || css.length === 0) return false;
        let el = document.querySelector(SKIN_SEL);
        const created = !el;
        if (!el) {
          el = document.createElement('style');
          el.setAttribute('data-dcui-skin', '');
          document.head.appendChild(el);
        }
        el.textContent = css;
        // 记录真实落点，用来区分"写进去了"和"写进去但不生效"
        watchState.styleCreated = created;
        watchState.styleCount = document.querySelectorAll(SKIN_SEL).length;
        watchState.styleInHead = !!(el.parentElement && el.parentElement.tagName === 'HEAD');
        watchState.styleLen = el.textContent.length;
        watchState.styleHasProbe = el.textContent.indexOf('PROBE') !== -1;
        watchState.sheetRules = el.sheet ? el.sheet.cssRules.length : -1;
        return true;
      };
      // 通道 A（精确）：fetch 版本号，变了就拉全文原地替换 <style>。
      // 通道 B（兜底）：A 连续失败时改用 <link rel="stylesheet"> 定期重载。
      //   为什么 B 能work而 A 可能不能：fetch 受 CSP connect-src 约束，
      //   而 <link> 走 style-src —— 宿主必须允许自己的样式表，同源 /api/skin 一定放行。
      //   B 的代价是每 15s 全量重载一次样式表（可能有一次样式重算），所以只在 A 不可用时启用。
      let fails = 0;
      let degraded = false;
      let link = null;
      let linkTimer = 0;

      const goDegraded = () => {
        if (degraded || typeof document === 'undefined' || !document.head) return;
        degraded = true;
        link = document.createElement('link');
        link.rel = 'stylesheet';
        link.setAttribute('data-dcui-live', '1');
        link.href = '/dsh-cursor-ui/api/skin?d=' + Date.now();
        // 兜底也可能被拦（style-src）。失败就静默放弃 —— 那时只剩重启一条路，不再重试打扰页面。
        link.onerror = () => { if (linkTimer) window.clearInterval(linkTimer); };
        document.head.appendChild(link);
        // 30 秒而不是 15 秒：每次重载样式表都会触发一次样式重算，
        // 太频繁会让人感觉"界面在抖"。30 秒是"改完样式去倒杯水回来就生效"的量级。
        linkTimer = window.setInterval(() => {
          if (link) link.href = '/dsh-cursor-ui/api/skin?d=' + Date.now();
        }, 30000);
      };

      const tick = () => {
        watchState.started = true;
        watchState.ticks += 1;
        watchState.styleFound = !!document.querySelector(SKIN_SEL);
        syncWidths();
        // 诊断上报挂在这里，而不是单独的 interval：tick 是已知稳定工作的节拍
        // （revOk 一直在涨），而单独的 geo interval 实测会静默停掉、age 涨到几分钟。
        // 10 拍 × 1.5s = 15s，和原来同频。
        // 8.1.8 · 双源合并：50-entry 的 15s interval 已删（原来与这里重复发）。
        // 频率 5s→15s：reportGeometry 每次做 3 次全文档 querySelectorAll，5s 一次是可见卡顿源。
        // 首次 2.5s 后先报一次（原来首报在 15s 后，很久没数据）。
        if ((watchState.ticks === 5 || watchState.ticks % 30 === 0) && typeof reportGeometry === 'function') {
          try { reportGeometry(); } catch { /* 诊断失败不影响样式同步 */ }
        }
        if (degraded) return;
        fetch('/dsh-cursor-ui/api/rev', { cache: 'no-store' })
          .then(response => response.json())
          .then(info => {
            fails = 0;
            watchState.revOk += 1;
            if (!info || !info.ok) return undefined;
            const next = String(info.rev);
            watchState.lastRev = next;
            // 8.1.7 · 原来 rev===null 时只记版本号就 return —— style 不存在时永远不会拉 skin。
            // 现在：style 缺失也算"要拉"，但最多每 5 秒重试一次（避免 220KB 每 500ms 空转）。
            const styleMissing = !document.querySelector(SKIN_SEL);
            const now = Date.now();
            const canRetryMissing = styleMissing && (now - lastMissingFetch > 5000);
            if (rev === null) rev = next;            // 首个 tick 只记录版本（保持原设计，不白换一次）
            const revChanged = next !== rev;
            if (!revChanged && !canRetryMissing) return undefined;
            if (styleMissing) lastMissingFetch = now;
            // 9.9.7：rev 必须在 skin 成功到手之后才推进 —— 提前推进会让一次 network 抖动
            // 把后续 tick 的 revChanged 判成 false，重试永不发生（热替换静默停摆）。
            return fetch('/dsh-cursor-ui/api/skin', { cache: 'no-store' })
              .then(response => response.text())
              .then(css => { if (applyCss(css)) { watchState.applied += 1; rev = next; } });
          })
          .catch(() => {
            fails += 1;
            watchState.revFail += 1;
            if (fails >= 4) goDegraded();
          });
      };

      // 5.10.0 响应速度：1500ms → 500ms（改样式文件后最多半秒生效）
      const timer = window.setInterval(tick, 500);
      return () => {
        window.clearInterval(timer);
        if (linkTimer) window.clearInterval(linkTimer);
        if (link) link.remove();
      };
    }

    /**
     * 几何上报：把按钮与各级祖先的真实矩形送到 Host 的 .state/diag.json。
     *
     * 为什么用 <img> 而不是 fetch：CSP 的 connect-src 会拦 fetch（实测过），
     * 而 img-src 一般放行同源图片。这条通道只用于诊断，失败对功能零影响。
     */

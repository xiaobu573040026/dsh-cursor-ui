// 50-entry -- apply(): wires everything into the host context

function apply(ctx) {
      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay',
        id: 'dcui',
        order: 30,
      }, DockEntry));
      // 计时只跑在浏览器里；SSR 冒烟测试时 document 不存在。
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        if (typeof ctx.effect === 'function') ctx.effect(() => startClocks(), 'dcui:block-clocks');
        else startClocks();
        if (typeof ctx.effect === 'function') ctx.effect(() => startOffscreen(), 'dcui:offscreen');
        else startOffscreen();
        if (typeof ctx.effect === 'function') ctx.effect(() => startBusyWatch(), 'dcui:busy');
        else startBusyWatch();
        if (typeof ctx.effect === 'function') ctx.effect(() => startToolStatus(), 'dcui:tool-status');
        else startToolStatus();
        // 样式监听不能挂在 ctx.effect 上：slot 一旦卸载，cleanup 会把它清掉，
        // 之后改样式就再没有任何通道（实测：会话切换后 canary 不再生效）。
        //
        // 守卫必须挂在 window 上，不能用模块级变量：宿主会把 client.js 求值多次
        // （实测 ticks 涨速是 interval 的数倍，且各实例的 rev 基线不同步，
        // 表现为"改样式没反应"）。window 上的标记跨实例唯一。
        if (!window.__dcuiWatchStarted) {
          window.__dcuiWatchStarted = true;
          startSkinWatch();
        }
        // 7.19.0：主题轮播常驻计时（旧的 interval 在 SettingsCarousel 里，关面板卸载即停）。
        startCarousel();
        // 7.20.0：思考流自动展示（流式自动展开 / 完成自动折叠 / 用户点击接管）。
        startThinkAuto();
        // 7.26.0：过程组自动展开（同 38-think-auto 的成熟模式）。
        startStepAuto();
        // 7.37.0：过程组折叠状态记忆（跨会话/跨刷新保留用户的展开·折叠选择）。
        startGroupMemo();
        // 7.41.0：按时段自动切主题（白天 cursor / 夜间 claude，与轮播互斥）。
        startThemeByTime();
        // 7.69.0：面板可访问名回填（row 标题 span → 控件 aria-label，读屏可达）。常驻无开关。
        startA11y();
        // 7.73.0：节日彩蛋（12 月下旬自动 🎄/🎆，每小时复查，off 时摘除）。
        startFestive();
        // 7.75.0：面板滚动记忆（重开面板回上次位置；切 tab 回顶仍由 48 负责）。
        startScrollMemo();
        if (!window.__dcuiGeoStarted) {
          window.__dcuiGeoStarted = true;
          window.setTimeout(reportGeometry, 1500);
          // 8.1.8 · 周期上报统一由 skin-watch 的 tick 驱动（原来两条通道 5s + 15s 同时打
          // reportGeometry，重复且是卡顿源之一）。这里只保留首报。
        }
      }
    }

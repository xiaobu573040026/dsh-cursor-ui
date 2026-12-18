// 02-storage -- localStorage read/write and state projection
function readLocal() {
      try {
        const raw = localStorage.getItem(LS_KEY);
        return raw ? merge(DEFAULTS, JSON.parse(raw)) : merge(DEFAULTS, null);
      } catch (error) {
        return merge(DEFAULTS, null);
      }
    }
    function writeLocal(value) { try { localStorage.setItem(LS_KEY, JSON.stringify(value)); } catch (error) { /* 隐私模式 */ } }
    /** 把设置投影到 :root 属性上；CSS 只认属性，不认 JS 状态。 */
    function project(value) {
      const node = document.documentElement;
      /*
       * 模板：只在选了非默认值时加属性。
       * 默认档必须 removeAttribute 而不是写 "default" —— 写了会留一个没有对应
       * CSS 规则的空属性，日后排查"为什么模板不生效"时容易误判。
       */
      if (value.theme && value.theme !== 'default') node.setAttribute('data-dcui-theme', String(value.theme)); else node.removeAttribute('data-dcui-theme');
      // 会话正文：字号 + 行高
      node.setAttribute('data-dcui-body', String(value.body || 'normal'));
      node.setAttribute('data-dcui-leading', String(value.leading || 'normal'));
      // 代码块：字号
      node.setAttribute('data-dcui-code', String(value.code || 'normal'));
      // 消息气泡：圆角
      node.setAttribute('data-dcui-bubble', String(value.bubble || 'md'));
      // 整列：宽度
      node.setAttribute('data-dcui-lane', String(value.lane || 'normal'));
      node.setAttribute('data-dcui-msg', String(value.msg || 'normal'));
      node.setAttribute('data-dcui-code-style', String(value.codeStyle || 'normal'));
      node.setAttribute('data-dcui-bubble-style', String(value.bubbleStyle || 'normal'));
      node.setAttribute('data-dcui-font', String(value.font || 'normal'));
      node.setAttribute('data-dcui-shadow', String(value.shadow || 'normal'));
      // 会话机制（5.2.0）：normal 档不写属性（等价于跟随模板），只有显式选择才写。
      // 必须逐个写字面量属性名：verify-settings 按字面量匹配投影，不能用循环拼。
      if (value.composer && value.composer !== 'normal') node.setAttribute('data-dcui-composer', String(value.composer)); else node.removeAttribute('data-dcui-composer');
      if (value.status && value.status !== 'normal') node.setAttribute('data-dcui-status', String(value.status)); else node.removeAttribute('data-dcui-status');
      if (value.timer && value.timer !== 'normal') node.setAttribute('data-dcui-timer', String(value.timer)); else node.removeAttribute('data-dcui-timer');
      if (value.fx && value.fx !== 'normal') node.setAttribute('data-dcui-fx', String(value.fx)); else node.removeAttribute('data-dcui-fx');
      node.setAttribute('data-dcui-motion', value.motion === 'off' ? 'off' : 'on');
      // 性能：离屏让路
      node.setAttribute('data-dcui-offscreen', value.offscreen ? '1' : '0');
      // 5.9.0 字体与配色：normal 档不写属性（跟随模板），显式选择才写。
      if (value.bg && value.bg !== 'normal') node.setAttribute('data-dcui-bg', String(value.bg)); else node.removeAttribute('data-dcui-bg');
      if (value.ink && value.ink !== 'normal') node.setAttribute('data-dcui-ink', String(value.ink)); else node.removeAttribute('data-dcui-ink');
      if (value.userBg && value.userBg !== 'normal') node.setAttribute('data-dcui-user-bg', String(value.userBg)); else node.removeAttribute('data-dcui-user-bg');
      if (value.userInk && value.userInk !== 'normal') node.setAttribute('data-dcui-user-ink', String(value.userInk)); else node.removeAttribute('data-dcui-user-ink');
      if (value.userFs && value.userFs !== 'normal') node.setAttribute('data-dcui-user-fs', String(value.userFs)); else node.removeAttribute('data-dcui-user-fs');
      if (value.userFont && value.userFont !== 'normal') node.setAttribute('data-dcui-user-font', String(value.userFont)); else node.removeAttribute('data-dcui-user-font');
      if (value.contrast && value.contrast !== 'normal') node.setAttribute('data-dcui-contrast', String(value.contrast)); else node.removeAttribute('data-dcui-contrast');
      // 5.12.0 细节与美化：normal / off 档不写属性（跟随模板/默认）。
      if (value.accent && value.accent !== 'normal') node.setAttribute('data-dcui-accent', String(value.accent)); else node.removeAttribute('data-dcui-accent');
      if (value.link && value.link !== 'normal') node.setAttribute('data-dcui-link', String(value.link)); else node.removeAttribute('data-dcui-link');
      if (value.table && value.table !== 'normal') node.setAttribute('data-dcui-table', String(value.table)); else node.removeAttribute('data-dcui-table');
      if (value.title && value.title !== 'normal') node.setAttribute('data-dcui-title', String(value.title)); else node.removeAttribute('data-dcui-title');
      if (value.bubbleMax && value.bubbleMax !== 'normal') node.setAttribute('data-dcui-bubble-max', String(value.bubbleMax)); else node.removeAttribute('data-dcui-bubble-max');
      if (value.codeWrap && value.codeWrap !== 'off') node.setAttribute('data-dcui-code-wrap', String(value.codeWrap)); else node.removeAttribute('data-dcui-code-wrap');
      if (value.selection && value.selection !== 'normal') node.setAttribute('data-dcui-selection', String(value.selection)); else node.removeAttribute('data-dcui-selection');
      if (value.scrollbar && value.scrollbar !== 'normal') node.setAttribute('data-dcui-scrollbar', String(value.scrollbar)); else node.removeAttribute('data-dcui-scrollbar');
      // 5.13.0 排版细节：normal / off 档不写属性。
      if (value.radius && value.radius !== 'normal') node.setAttribute('data-dcui-radius', String(value.radius)); else node.removeAttribute('data-dcui-radius');
      if (value.quote && value.quote !== 'normal') node.setAttribute('data-dcui-quote', String(value.quote)); else node.removeAttribute('data-dcui-quote');
      if (value.thead && value.thead !== 'normal') node.setAttribute('data-dcui-thead', String(value.thead)); else node.removeAttribute('data-dcui-thead');
      if (value.marker && value.marker !== 'normal') node.setAttribute('data-dcui-marker', String(value.marker)); else node.removeAttribute('data-dcui-marker');
      if (value.emph && value.emph !== 'normal') node.setAttribute('data-dcui-emph', String(value.emph)); else node.removeAttribute('data-dcui-emph');
      if (value.codeMax && value.codeMax !== 'normal') node.setAttribute('data-dcui-code-max', String(value.codeMax)); else node.removeAttribute('data-dcui-code-max');
      if (value.hideClock === 'on') node.setAttribute('data-dcui-hide-clock', '1'); else node.removeAttribute('data-dcui-hide-clock');
      if (value.hideStatus === 'on') node.setAttribute('data-dcui-hide-status', '1'); else node.removeAttribute('data-dcui-hide-status');
      // 5.16.0 文字微调
      if (value.letter && value.letter !== 'normal') node.setAttribute('data-dcui-letter', String(value.letter)); else node.removeAttribute('data-dcui-letter');
      if (value.paraGap && value.paraGap !== 'normal') node.setAttribute('data-dcui-para-gap', String(value.paraGap)); else node.removeAttribute('data-dcui-para-gap');
      if (value.indent === 'on') node.setAttribute('data-dcui-indent', '1'); else node.removeAttribute('data-dcui-indent');
      // 5.17.0 元素微调
      if (value.imgMax && value.imgMax !== 'normal') node.setAttribute('data-dcui-img-max', String(value.imgMax)); else node.removeAttribute('data-dcui-img-max');
      if (value.tableFs && value.tableFs !== 'normal') node.setAttribute('data-dcui-table-fs', String(value.tableFs)); else node.removeAttribute('data-dcui-table-fs');
      if (value.quoteFs && value.quoteFs !== 'normal') node.setAttribute('data-dcui-quote-fs', String(value.quoteFs)); else node.removeAttribute('data-dcui-quote-fs');
      if (value.focus && value.focus !== 'normal') node.setAttribute('data-dcui-focus', String(value.focus)); else node.removeAttribute('data-dcui-focus');
      if (value.headingRule === 'on') node.setAttribute('data-dcui-heading-rule', '1'); else node.removeAttribute('data-dcui-heading-rule');
      // 5.18.0 机制密度
      if (value.density && value.density !== 'normal') node.setAttribute('data-dcui-density', String(value.density)); else node.removeAttribute('data-dcui-density');
      if (value.codeHeader === 'hide') node.setAttribute('data-dcui-code-header', 'hide'); else node.removeAttribute('data-dcui-code-header');
      if (value.codeLh && value.codeLh !== 'normal') node.setAttribute('data-dcui-code-lh', String(value.codeLh)); else node.removeAttribute('data-dcui-code-lh');
      if (value.hideThink === 'on') node.setAttribute('data-dcui-hide-think', '1'); else node.removeAttribute('data-dcui-hide-think');
      // 7.20.0 思考流自动展示：总是写 on/off（默认 on，关掉即 off）
      node.setAttribute('data-dcui-think-auto', value.thinkAuto === 'off' ? 'off' : 'on');
      // 7.21.0 思考完成后是否自动折叠
      node.setAttribute('data-dcui-think-auto-fold', value.thinkAutoFold === 'off' ? 'off' : 'on');
      // 7.23.0 发送中/待处理状态提示
      node.setAttribute('data-dcui-send-state', value.sendState === 'off' ? 'off' : 'on');
      // 7.24.0 过程组样式
        // 7.25.0 动作行显示（hover / always）
      node.setAttribute('data-dcui-actions-reveal', value.actionsReveal === 'always' ? 'always' : 'hover');
      // 7.26.0 过程组自动展开
      node.setAttribute('data-dcui-step-auto', value.stepAuto === 'on' ? 'on' : 'off');
      // 7.27.0 本轮统计显示
      node.setAttribute('data-dcui-turn-stats', value.turnStats === 'on' ? 'on' : 'off');
      // 7.34.0 输入阶段提示
      node.setAttribute('data-dcui-composer-phase', value.composerPhase === 'on' ? 'on' : 'off');
      // 7.35.0 计时格式（en: 1m30s / zh: 1分30秒）
      node.setAttribute('data-dcui-clock-fmt', value.clockFmt === 'zh' ? 'zh' : 'en');
      // 7.36.0 侧栏滚动条
      node.setAttribute('data-dcui-sidebar-scroll', value.sidebarScroll === 'hidden' ? 'hidden' : 'normal');
      // 7.37.0 过程组折叠记忆
      node.setAttribute('data-dcui-group-memo', value.groupMemo === 'on' ? 'on' : 'off');
      // 7.38.0 行内过程块竖线
      node.setAttribute('data-dcui-inline-think', value.inlineThink === 'line' ? 'line' : 'normal'); node.setAttribute('data-dcui-turn-total', value.turnTotal === 'off' ? 'off' : 'on'); node.setAttribute('data-dcui-clock-label', value.clockLabel === 'hide' ? 'hide' : 'normal'); node.setAttribute('data-dcui-group-head', value.groupHead === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-input-scroll', value.inputScroll === 'hidden' ? 'hidden' : 'normal'); node.setAttribute('data-dcui-chevron-spin', value.chevronSpin === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-placeholder-fade', value.placeholderFade === 'off' ? 'off' : 'on'); node.setAttribute('data-dcui-stat-pill', String(value.statPill || 'normal')); node.setAttribute('data-dcui-fold-fade', value.foldFade === 'off' ? 'off' : 'on'); node.setAttribute('data-dcui-code-wrap-color', value.codeWrapColor === 'muted' ? 'muted' : 'normal'); node.setAttribute('data-dcui-sub-agent-mark', value.subAgentMark === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-body-line', value.bodyLine === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-scroll-hint', value.scrollHint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-subcall-hint', value.subcallHint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-follow-tint', value.followTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-expand-hint', value.expandHint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-summary-tint', value.summaryTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-dock-sep', value.dockSep === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-steering-mark', value.steeringMark === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-icon-accent', value.iconAccent === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-process-open', value.processOpen === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-subcalls-indent', value.subcallsIndent === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-call-row-tint', value.callRowTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-overlay-glow', value.overlayGlow === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-panel-tint', value.panelTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-drawer-tint', value.drawerTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-right-tint', value.rightTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-header-line', value.headerLine === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-drag-dim', value.dragDim === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-right-collapse', value.rightCollapse === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-shell-bottom-line', value.shellBottomLine === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-inspect-scope', value.inspectScope === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-leading-line', value.leadingLine === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-overlay-dim', value.overlayDim === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-seat-blur', value.seatBlur === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-region-tint', value.regionTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-winbar-tint', value.winbarTint === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-error-turn', value.errorTurn === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-sys-line-dim', value.sysLineDim === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-head-hover', value.headHover === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-festive-toggle', value.festive === 'off' ? 'off' : 'auto'); node.setAttribute('data-dcui-anim-dim', value.animDim === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-scroll-hide', value.scrollHide === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-group-compact', value.groupCompact === 'on' ? 'on' : 'off'); node.setAttribute('data-dcui-scroll-memo', value.scrollMemo === 'on' ? 'on' : 'off');
      // 7.28.0 轮次分隔线
      node.setAttribute('data-dcui-turn-rule', value.turnRule === 'dashed' ? 'dashed' : 'off');
      // 7.29.0 流式光标
      node.setAttribute('data-dcui-stream-caret', value.streamCaret === 'on' ? 'on' : 'off');
      // 7.30.0 附件卡片
      node.setAttribute('data-dcui-attach-style', value.attachStyle === 'card' ? 'card' : 'normal');
      // 7.31.0 工具类型着色
      node.setAttribute('data-dcui-tool-tint', value.toolTint === 'on' ? 'on' : 'off');
      if (value.hideTool === 'on') node.setAttribute('data-dcui-hide-tool', '1'); else node.removeAttribute('data-dcui-hide-tool');
      if (value.hrStyle && value.hrStyle !== 'normal') node.setAttribute('data-dcui-hr-style', String(value.hrStyle)); else node.removeAttribute('data-dcui-hr-style');
      if (value.listIndent && value.listIndent !== 'normal') node.setAttribute('data-dcui-list-indent', String(value.listIndent)); else node.removeAttribute('data-dcui-list-indent');
      if (value.tablePad && value.tablePad !== 'normal') node.setAttribute('data-dcui-table-pad', String(value.tablePad)); else node.removeAttribute('data-dcui-table-pad');
      if (value.headingWeight && value.headingWeight !== 'normal') node.setAttribute('data-dcui-heading-weight', String(value.headingWeight)); else node.removeAttribute('data-dcui-heading-weight');
      if (value.codePad && value.codePad !== 'normal') node.setAttribute('data-dcui-code-pad', String(value.codePad)); else node.removeAttribute('data-dcui-code-pad');
      if (value.codeInline && value.codeInline !== 'normal') node.setAttribute('data-dcui-code-inline', String(value.codeInline)); else node.removeAttribute('data-dcui-code-inline');
      if (value.imgRadius && value.imgRadius !== 'normal') node.setAttribute('data-dcui-img-radius', String(value.imgRadius)); else node.removeAttribute('data-dcui-img-radius');
      if (value.liGap && value.liGap !== 'normal') node.setAttribute('data-dcui-li-gap', String(value.liGap)); else node.removeAttribute('data-dcui-li-gap');
      if (value.linkHover && value.linkHover !== 'normal') node.setAttribute('data-dcui-link-hover', String(value.linkHover)); else node.removeAttribute('data-dcui-link-hover');
      if (value.headingGap && value.headingGap !== 'normal') node.setAttribute('data-dcui-heading-gap', String(value.headingGap)); else node.removeAttribute('data-dcui-heading-gap');
      if (value.codeRadius && value.codeRadius !== 'normal') node.setAttribute('data-dcui-code-radius', String(value.codeRadius)); else node.removeAttribute('data-dcui-code-radius');
      if (value.tableRadius && value.tableRadius !== 'normal') node.setAttribute('data-dcui-table-radius', String(value.tableRadius)); else node.removeAttribute('data-dcui-table-radius');
      if (value.quoteRadius && value.quoteRadius !== 'normal') node.setAttribute('data-dcui-quote-radius', String(value.quoteRadius)); else node.removeAttribute('data-dcui-quote-radius');
      if (value.inputRadius && value.inputRadius !== 'normal') node.setAttribute('data-dcui-input-radius', String(value.inputRadius)); else node.removeAttribute('data-dcui-input-radius');
      if (value.codeFont && value.codeFont !== 'normal') node.setAttribute('data-dcui-code-font', String(value.codeFont)); else node.removeAttribute('data-dcui-code-font');
      if (value.bubblePad && value.bubblePad !== 'normal') node.setAttribute('data-dcui-bubble-pad', String(value.bubblePad)); else node.removeAttribute('data-dcui-bubble-pad');
      if (value.scrollbarColor && value.scrollbarColor !== 'normal') node.setAttribute('data-dcui-scrollbar-color', String(value.scrollbarColor)); else node.removeAttribute('data-dcui-scrollbar-color');
      if (value.linkColor && value.linkColor !== 'normal') node.setAttribute('data-dcui-link-color', String(value.linkColor)); else node.removeAttribute('data-dcui-link-color');
      if (value.quoteItalic === 'on') node.setAttribute('data-dcui-quote-italic', '1'); else node.removeAttribute('data-dcui-quote-italic');
      if (value.headingLetter && value.headingLetter !== 'normal') node.setAttribute('data-dcui-heading-letter', String(value.headingLetter)); else node.removeAttribute('data-dcui-heading-letter');
      if (value.codeInk && value.codeInk !== 'normal') node.setAttribute('data-dcui-code-ink', String(value.codeInk)); else node.removeAttribute('data-dcui-code-ink');
      if (value.imgHover === 'on') node.setAttribute('data-dcui-img-hover', '1'); else node.removeAttribute('data-dcui-img-hover');
      if (value.quoteInk && value.quoteInk !== 'normal') node.setAttribute('data-dcui-quote-ink', String(value.quoteInk)); else node.removeAttribute('data-dcui-quote-ink');
      if (value.headingColor && value.headingColor !== 'normal') node.setAttribute('data-dcui-heading-color', String(value.headingColor)); else node.removeAttribute('data-dcui-heading-color');
      if (value.tableHover === 'on') node.setAttribute('data-dcui-table-hover', '1'); else node.removeAttribute('data-dcui-table-hover');
      if (value.bodyWeight && value.bodyWeight !== 'normal') node.setAttribute('data-dcui-body-weight', String(value.bodyWeight)); else node.removeAttribute('data-dcui-body-weight');
      if (value.timerFs && value.timerFs !== 'normal') node.setAttribute('data-dcui-timer-fs', String(value.timerFs)); else node.removeAttribute('data-dcui-timer-fs');
      if (value.bubbleGlow === 'on') node.setAttribute('data-dcui-bubble-glow', '1'); else node.removeAttribute('data-dcui-bubble-glow');
      if (value.imgBorder === 'on') node.setAttribute('data-dcui-img-border', '1'); else node.removeAttribute('data-dcui-img-border');
      if (value.codeShadow === 'on') node.setAttribute('data-dcui-code-shadow', '1'); else node.removeAttribute('data-dcui-code-shadow');
      if (value.listBullet && value.listBullet !== 'normal') node.setAttribute('data-dcui-list-bullet', String(value.listBullet)); else node.removeAttribute('data-dcui-list-bullet');
      if (value.hrWidth && value.hrWidth !== 'normal') node.setAttribute('data-dcui-hr-width', String(value.hrWidth)); else node.removeAttribute('data-dcui-hr-width');
      if (value.imgWidth && value.imgWidth !== 'normal') node.setAttribute('data-dcui-img-width', String(value.imgWidth)); else node.removeAttribute('data-dcui-img-width');
      if (value.quoteBorder && value.quoteBorder !== 'normal') node.setAttribute('data-dcui-quote-border', String(value.quoteBorder)); else node.removeAttribute('data-dcui-quote-border');
      if (value.linkUnderline && value.linkUnderline !== 'normal') node.setAttribute('data-dcui-link-underline', String(value.linkUnderline)); else node.removeAttribute('data-dcui-link-underline');
      if (value.hrColor && value.hrColor !== 'normal') node.setAttribute('data-dcui-hr-color', String(value.hrColor)); else node.removeAttribute('data-dcui-hr-color');
      if (value.imgShadow === 'on') node.setAttribute('data-dcui-img-shadow', '1'); else node.removeAttribute('data-dcui-img-shadow');
      if (value.cellValign && value.cellValign !== 'normal') node.setAttribute('data-dcui-cell-valign', String(value.cellValign)); else node.removeAttribute('data-dcui-cell-valign');
      if (value.paraIndent === 'on') node.setAttribute('data-dcui-para-indent', '1'); else node.removeAttribute('data-dcui-para-indent');
      if (value.olStyle && value.olStyle !== 'normal') node.setAttribute('data-dcui-ol-style', String(value.olStyle)); else node.removeAttribute('data-dcui-ol-style');
      if (value.imgAlign && value.imgAlign !== 'normal') node.setAttribute('data-dcui-img-align', String(value.imgAlign)); else node.removeAttribute('data-dcui-img-align');
      if (value.quotePad && value.quotePad !== 'normal') node.setAttribute('data-dcui-quote-pad', String(value.quotePad)); else node.removeAttribute('data-dcui-quote-pad');
      if (value.tableBorder && value.tableBorder !== 'normal') node.setAttribute('data-dcui-table-border', String(value.tableBorder)); else node.removeAttribute('data-dcui-table-border');
      if (value.headingUpper === 'on') node.setAttribute('data-dcui-heading-upper', '1'); else node.removeAttribute('data-dcui-heading-upper');
      if (value.headingGradient && value.headingGradient !== 'off') node.setAttribute('data-dcui-heading-gradient', String(value.headingGradient)); else node.removeAttribute('data-dcui-heading-gradient');
      if (value.bubbleFloat === 'on') node.setAttribute('data-dcui-bubble-float', '1'); else node.removeAttribute('data-dcui-bubble-float');
      if (value.codeShine === 'on') node.setAttribute('data-dcui-code-shine', '1'); else node.removeAttribute('data-dcui-code-shine');
      if (value.statusPulse === 'on') node.setAttribute('data-dcui-status-pulse', '1'); else node.removeAttribute('data-dcui-status-pulse');
      if (value.caretBeat === 'on') node.setAttribute('data-dcui-caret-beat', '1'); else node.removeAttribute('data-dcui-caret-beat');
      if (value.msgEnter === 'on') node.setAttribute('data-dcui-msg-enter', '1'); else node.removeAttribute('data-dcui-msg-enter');
      if (value.scrollFade === 'on') node.setAttribute('data-dcui-scroll-fade', '1'); else node.removeAttribute('data-dcui-scroll-fade');
      if (value.markGlow === 'on') node.setAttribute('data-dcui-mark-glow', '1'); else node.removeAttribute('data-dcui-mark-glow');
      if (value.bubbleTilt === 'on') node.setAttribute('data-dcui-bubble-tilt', '1'); else node.removeAttribute('data-dcui-bubble-tilt');
      if (value.caretTheme === 'accent') node.setAttribute('data-dcui-caret-theme', 'accent'); else node.removeAttribute('data-dcui-caret-theme');
      if (value.foldSmooth === 'on') node.setAttribute('data-dcui-fold-smooth', '1'); else node.removeAttribute('data-dcui-fold-smooth');
      if (value.imageFilter && value.imageFilter !== 'normal') node.setAttribute('data-dcui-image-filter', String(value.imageFilter)); else node.removeAttribute('data-dcui-image-filter');
      if (value.bubbleInset === 'on') node.setAttribute('data-dcui-bubble-inset', '1'); else node.removeAttribute('data-dcui-bubble-inset');
      if (value.headingUnderline === 'on') node.setAttribute('data-dcui-heading-underline', '1'); else node.removeAttribute('data-dcui-heading-underline');
      if (value.codeLineHover === 'on') node.setAttribute('data-dcui-code-line-hover', '1'); else node.removeAttribute('data-dcui-code-line-hover');
      if (value.tableStripe === 'on') node.setAttribute('data-dcui-table-stripe', '1'); else node.removeAttribute('data-dcui-table-stripe');
      if (value.codeLang === 'on') node.setAttribute('data-dcui-code-lang', '1'); else node.removeAttribute('data-dcui-code-lang');
      if (value.quoteBg === 'on') node.setAttribute('data-dcui-quote-bg', '1'); else node.removeAttribute('data-dcui-quote-bg');
      if (value.linkItalic === 'on') node.setAttribute('data-dcui-link-italic', '1'); else node.removeAttribute('data-dcui-link-italic');
      if (value.imgFrame === 'on') node.setAttribute('data-dcui-img-frame', '1'); else node.removeAttribute('data-dcui-img-frame');
      if (value.bubbleEdge === 'on') node.setAttribute('data-dcui-bubble-edge', '1'); else node.removeAttribute('data-dcui-bubble-edge');
      if (value.listDash && value.listDash !== 'off') node.setAttribute('data-dcui-list-dash', String(value.listDash)); else node.removeAttribute('data-dcui-list-dash');
      if (value.codeGlow === 'on') node.setAttribute('data-dcui-code-glow', '1'); else node.removeAttribute('data-dcui-code-glow');
      if (value.headingMono === 'on') node.setAttribute('data-dcui-heading-mono', '1'); else node.removeAttribute('data-dcui-heading-mono');
      if (value.linkArrow === 'on') node.setAttribute('data-dcui-link-arrow', '1'); else node.removeAttribute('data-dcui-link-arrow');
      if (value.scrollGlow === 'on') node.setAttribute('data-dcui-scroll-glow', '1'); else node.removeAttribute('data-dcui-scroll-glow');
      if (value.popGlass && value.popGlass !== 'solid') node.setAttribute('data-dcui-pop-glass', String(value.popGlass)); else node.removeAttribute('data-dcui-pop-glass');
      if (value.popPos && value.popPos !== 'auto') node.setAttribute('data-dcui-pop-pos', String(value.popPos)); else node.removeAttribute('data-dcui-pop-pos');
      if (value.bubbleNoise === 'on') node.setAttribute('data-dcui-bubble-noise', '1'); else node.removeAttribute('data-dcui-bubble-noise');
      if (value.clockFs && value.clockFs !== 'normal') node.setAttribute('data-dcui-clock-fs', String(value.clockFs)); else node.removeAttribute('data-dcui-clock-fs');
      if (value.statusPos && value.statusPos !== 'auto') node.setAttribute('data-dcui-status-pos', String(value.statusPos)); else node.removeAttribute('data-dcui-status-pos');
      if (value.selBg === 'on') node.setAttribute('data-dcui-sel-bg', '1'); else node.removeAttribute('data-dcui-sel-bg');
      if (value.focusRing === 'on') node.setAttribute('data-dcui-focus-ring', '1'); else node.removeAttribute('data-dcui-focus-ring');
      if (value.kbdStyle && value.kbdStyle !== 'normal') node.setAttribute('data-dcui-kbd-style', String(value.kbdStyle)); else node.removeAttribute('data-dcui-kbd-style');
      if (value.detailsStyle === 'on') node.setAttribute('data-dcui-details-style', '1'); else node.removeAttribute('data-dcui-details-style');
      if (value.errorTint === 'on') node.setAttribute('data-dcui-error-tint', '1'); else node.removeAttribute('data-dcui-error-tint');
      if (value.highContrast && value.highContrast !== 'off') node.setAttribute('data-dcui-high-contrast', String(value.highContrast)); else node.removeAttribute('data-dcui-high-contrast');
      if (value.placeholderTone && value.placeholderTone !== 'normal') node.setAttribute('data-dcui-placeholder-tone', String(value.placeholderTone)); else node.removeAttribute('data-dcui-placeholder-tone');
      if (value.historyTone && value.historyTone !== 'normal') node.setAttribute('data-dcui-history-tone', String(value.historyTone)); else node.removeAttribute('data-dcui-history-tone');
      if (value.paraAlign && value.paraAlign !== 'normal') node.setAttribute('data-dcui-para-align', String(value.paraAlign)); else node.removeAttribute('data-dcui-para-align');
      if (value.emphColor && value.emphColor !== 'normal') node.setAttribute('data-dcui-emph-color', String(value.emphColor)); else node.removeAttribute('data-dcui-emph-color');
      if (value.linkWeight && value.linkWeight !== 'normal') node.setAttribute('data-dcui-link-weight', String(value.linkWeight)); else node.removeAttribute('data-dcui-link-weight');
      if (value.thAlign === 'center') node.setAttribute('data-dcui-th-align', 'center'); else node.removeAttribute('data-dcui-th-align');
      if (value.hrGap && value.hrGap !== 'normal') node.setAttribute('data-dcui-hr-gap', String(value.hrGap)); else node.removeAttribute('data-dcui-hr-gap');
      if (value.headingAlign === 'center') node.setAttribute('data-dcui-heading-align', 'center'); else node.removeAttribute('data-dcui-heading-align');
      if (value.tableHeadUpper === 'on') node.setAttribute('data-dcui-table-head-upper', '1'); else node.removeAttribute('data-dcui-table-head-upper');
      if (value.bubbleBorder === 'on') node.setAttribute('data-dcui-bubble-border', '1'); else node.removeAttribute('data-dcui-bubble-border');
      if (value.codeWeight && value.codeWeight !== 'normal') node.setAttribute('data-dcui-code-weight', String(value.codeWeight)); else node.removeAttribute('data-dcui-code-weight');
      if (value.imgOpacity && value.imgOpacity !== 'normal') node.setAttribute('data-dcui-img-opacity', String(value.imgOpacity)); else node.removeAttribute('data-dcui-img-opacity');
      if (value.hrThick === 'on') node.setAttribute('data-dcui-hr-thick', '1'); else node.removeAttribute('data-dcui-hr-thick');
      if (value.emphWeight && value.emphWeight !== 'normal') node.setAttribute('data-dcui-emph-weight', String(value.emphWeight)); else node.removeAttribute('data-dcui-emph-weight');
      if (value.codeBorder === 'on') node.setAttribute('data-dcui-code-border', '1'); else node.removeAttribute('data-dcui-code-border');
      if (value.markerSize && value.markerSize !== 'normal') node.setAttribute('data-dcui-marker-size', String(value.markerSize)); else node.removeAttribute('data-dcui-marker-size');
      if (value.headingItalic === 'on') node.setAttribute('data-dcui-heading-italic', '1'); else node.removeAttribute('data-dcui-heading-italic');
      if (value.markStyle && value.markStyle !== 'normal') node.setAttribute('data-dcui-mark-style', String(value.markStyle)); else node.removeAttribute('data-dcui-mark-style');
      if (value.tableTabular === 'on') node.setAttribute('data-dcui-table-tabular', '1'); else node.removeAttribute('data-dcui-table-tabular');
      if (value.tableHeadWeight && value.tableHeadWeight !== 'normal') node.setAttribute('data-dcui-table-head-weight', String(value.tableHeadWeight)); else node.removeAttribute('data-dcui-table-head-weight');
      if (value.codeTabSize && value.codeTabSize !== 'normal') node.setAttribute('data-dcui-code-tab-size', String(value.codeTabSize)); else node.removeAttribute('data-dcui-code-tab-size');
      if (value.hrSoft === 'on') node.setAttribute('data-dcui-hr-soft', '1'); else node.removeAttribute('data-dcui-hr-soft');
      if (value.cardGap && value.cardGap !== 'normal') node.setAttribute('data-dcui-card-gap', String(value.cardGap)); else node.removeAttribute('data-dcui-card-gap');
      if (value.cardTint && value.cardTint !== 'normal') node.setAttribute('data-dcui-card-tint', String(value.cardTint)); else node.removeAttribute('data-dcui-card-tint');
      if (value.cardRadius && value.cardRadius !== 'normal') node.setAttribute('data-dcui-card-radius', String(value.cardRadius)); else node.removeAttribute('data-dcui-card-radius');
      if (value.cardStroke && value.cardStroke !== 'normal') node.setAttribute('data-dcui-card-stroke', String(value.cardStroke)); else node.removeAttribute('data-dcui-card-stroke');
      // 5.14.0 自定义 CSS：一个 <style data-dcui-custom-css> 节点，内容 = 用户写的 CSS。
      // 用 style 元素而不是属性是因为 CSS 文本可能很长（上限 64KB state body）。
      let customEl = document.querySelector('style[data-dcui-custom-css]');
      if (!customEl) {
        customEl = document.createElement('style');
        customEl.setAttribute('data-dcui-custom-css', '1');
        document.head.appendChild(customEl);
      }
      const customCss = typeof value.customCss === 'string' ? value.customCss.slice(0, 12000) : '';
      if (customEl.textContent !== customCss) customEl.textContent = customCss;
      // 5.15.0 自定义字体：内联 CSS 变量（任意字体名，可能含引号/逗号）+ 一个 data 属性供 CSS 门禁对应
      if (typeof value.fontName === 'string' && value.fontName.trim()) {
        node.style.setProperty('--dcui-font-custom', value.fontName.trim());
        node.setAttribute('data-dcui-font-name', '1');
      } else {
        node.style.removeProperty('--dcui-font-custom');
        node.removeAttribute('data-dcui-font-name');
      }
    }
    /**
     * R8：离屏渲染让路（可开关，默认关）。
     * 用 IntersectionObserver + 2000px 的 rootMargin 判断"离视口够远"，
     * 只给这些行打 data-dcui-far；真正跳过渲染的是 CSS 里的 content-visibility。
     * 默认关的理由：content-visibility 在首次滚到未渲染区域时可能引起一次高度校正，
     * 而"滚动时突然跳一下"正是旧版被投诉最多的问题。让用户自己决定值不值得换性能。
     */

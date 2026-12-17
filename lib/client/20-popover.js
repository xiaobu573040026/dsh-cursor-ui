// 20-popover -- floating panel positioning and header

function Popover({ anchor, open, onClose, children }) {
      const [style, setStyle] = useState(null);
      const ref = useRef(null);
      // 8.0.1：onClose 是调用方每次渲染新建的箭头函数（() => setOpen(false)）。
      // 依赖它的 effect 会在「值变化→重渲染」时反复重跑 —— 那会把面板重新聚焦并滚回顶部。
      // 用 ref 持最新 onClose，让监听 effect 的依赖只有 [open]。
      const onCloseRef = useRef(onClose);
      onCloseRef.current = onClose;

      const place = useCallback(() => {
        const el = anchor && anchor.current;
        const node = ref.current;
        if (!el || !node) return;
        const rect = el.getBoundingClientRect();
        const gap = 8;
        const margin = 16;
        const width = Math.min(340, window.innerWidth - 24);
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
        /*
         * 方向判定只能用「内容自然高度」scrollHeight，绝不能用 offsetHeight。
         *
         * offsetHeight 是被 maxHeight 截断后的可见高度。用它判方向会形成反馈环：
         *   向上展开 -> maxHeight 变大 -> offsetHeight 变大 -> 判定放不下 -> 改成向下
         *   -> maxHeight 变小 -> offsetHeight 变小 -> 又判定放得下 -> 改回向上 ...
         * 滚动浮层时 scroll 事件触发 place()，每一拍翻转一次：maxHeight 884 <-> 92、
         * top/bottom 互换 —— 这就是「滚动无限抖动、然后浮层看起来消失」的根因。
         * scrollHeight 与当前 maxHeight 无关，方向因此稳定。
         */
        const natural = node.scrollHeight || 240;
        // 固定高度上限：内容再多也只到 520px（或视口的 70%），在内部滚动，不再随内容长高。
        const maxH = Math.min(520, Math.round(window.innerHeight * 0.7));
        const want = Math.min(natural, maxH);
        const spaceAbove = rect.top - margin;
        const spaceBelow = window.innerHeight - rect.bottom - margin;
        const rise = spaceAbove >= want || spaceAbove > spaceBelow;
        const room = Math.max(0, rise ? spaceAbove : spaceBelow);
        const maxHeight = Math.max(0, Math.min(maxH, room));
        const next = {
          left: left + 'px',
          width: width + 'px',
          maxHeight: maxHeight + 'px',
          ...(rise
            ? { bottom: (window.innerHeight - rect.top + gap) + 'px' }
            : { top: (rect.bottom + gap) + 'px' }),
        };
        // 值没变就不 setState：滚动时每次 new 对象都会触发一轮渲染，纯属浪费。
        setStyle(prev => {
          if (prev
            && prev.left === next.left && prev.width === next.width
            && prev.maxHeight === next.maxHeight
            && prev.top === next.top && prev.bottom === next.bottom) return prev;
          return next;
        });
      }, [anchor]);

      useIsoLayoutEffect(() => {
        if (!open) { setStyle(null); return undefined; }
        place();
        let frame = 0;
        const schedule = () => {
          if (frame) return;
          frame = requestAnimationFrame(() => { frame = 0; place(); });
        };
        /*
         * 浮层内部滚动（内容超长时）不该触发重新定位：
         * scroll 事件在捕获阶段也会到 window，如果照单全收，每滚一下就跑一次 place()。
         * 方向判定稳定之后它不会再翻面，但仍会白白重排一轮；直接忽略更干净。
         */
        const onScroll = event => {
          const node = ref.current;
          if (node && event && event.target && node.contains && node.contains(event.target)) return;
          schedule();
        };
        window.addEventListener('resize', schedule);
        window.addEventListener('scroll', onScroll, true);
        return () => {
          if (frame) cancelAnimationFrame(frame);
          window.removeEventListener('resize', schedule);
          window.removeEventListener('scroll', onScroll, true);
        };
      }, [open, place]);

      useEffect(() => {
        if (!open) return undefined;
        const onKey = event => {
          if (event.key === 'Escape') {
            // 7.71.0 分级 Esc 契约：先给面板内控件（搜索框）消费的机会，被 preventDefault 则不关面板。
            const claim = new CustomEvent('dcui:esc-claim', { cancelable: true });
            window.dispatchEvent(claim);
            if (claim.defaultPrevented) return;
            onCloseRef.current();
            return;
          }
          // 面板内快捷键：不改输入焦点时，把按键广播给面板（设置面板据此快速操作）
          const t = event.target;
          const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
          if (!typing && /^[0-9/]$/.test(event.key)) {
            window.dispatchEvent(new CustomEvent('dcui:shortcut', { detail: { key: event.key } }));
          }
        };
        const onDown = event => {
          const node = ref.current;
          if (!node) return;
          if (node.contains(event.target)) return;
          if (anchor && anchor.current && anchor.current.contains(event.target)) return;
          onCloseRef.current();
        };
        const focusables = root => Array.prototype.slice.call(
          (root || document).querySelectorAll('input, select, textarea, button, [tabindex]:not([tabindex="-1"])')
        ).filter(el => !el.disabled && el.offsetParent !== null || el.tagName === 'BUTTON');
        const onKey2 = event => {
          if (event.key !== 'Tab') return;
          const panel = ref.current;
          if (!panel) return;
          const list = focusables(panel);
          if (!list.length) return;
          const idx = list.indexOf(document.activeElement);
          if (event.shiftKey) {
            if (idx <= 0) { event.preventDefault(); list[list.length - 1].focus(); }
          } else if (idx === list.length - 1) {
            event.preventDefault(); list[0].focus();
          } else if (idx === -1 && !panel.contains(document.activeElement)) {
            event.preventDefault(); list[0].focus();
          }
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('keydown', onKey2);
        document.addEventListener('mousedown', onDown, true);
        return () => {
          document.removeEventListener('keydown', onKey);
          document.removeEventListener('keydown', onKey2);
          document.removeEventListener('mousedown', onDown, true);
        };
      }, [open, anchor]);

      // 8.0.1 焦点管理独立成 effect：只在开关面板时跑一次。
      // 之前它与监听同处一个 effect 且依赖 onClose → 每次改设置（父重渲染）都会
      // cleanup 归还焦点 + 重跑 first.focus()，浏览器把面板滚回顶部（点开关跳顶）。
      useEffect(() => {
        if (!open) return undefined;
        const prevFocus = document.activeElement;
        const panelNode = ref.current;
        const focusables = root => Array.prototype.slice.call(
          (root || document).querySelectorAll('input, select, textarea, button, [tabindex]:not([tabindex="-1"])')
        ).filter(el => !el.disabled && el.offsetParent !== null || el.tagName === 'BUTTON');
        const first = panelNode ? focusables(panelNode)[0] : null;
        const timer = first && typeof first.focus === 'function'
          ? setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (error) { first.focus(); } }, 0)
          : 0;
        return () => {
          if (timer) clearTimeout(timer);
          if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
            try { prevFocus.focus({ preventScroll: true }); } catch (error) { /* 元素已卸载则放弃 */ }
          }
        };
      }, [open]);

      if (!open) return null;
      const panel = h('div', { ref: ref, className: 'dcui-pop', style: style || { left: 8, bottom: 8 }, role: 'dialog' }, children);
      return createPortal ? createPortal(panel, document.body) : panel;
    }

    function PopHead({ title, onClose }) {
      return h('div', { className: 'dcui-pop-head' },
        h('span', { className: 'dcui-pop-title' }, title),
        h('button', { type: 'button', className: 'dcui-pop-close', onClick: onClose, 'aria-label': '关闭' },
          h(Icon, { path: ICON_CLOSE, size: 14 })));
    }

// 24-dock -- DockEntry: settings button, portaled out of the composer's stacking context

/**
 * 为什么必须 portal 到 body：
 *
 * 按钮要贴在"侧边栏与输入框之间"那块空白。它注册在 conversation.input.overlay 槽里，
 * 而那个槽在 .card 内部 —— .card 的某个祖先创建了层叠上下文（transform/filter/
 * will-change 之类），导致 z-index 再高也出不去。
 *
 * 实测证据：z-index 从 2147483400 提到 2147483640（接近上限）后，
 * elementFromPoint 命中的仍是侧边栏的会话行 wnFoaW_sessionRow。
 *
 * 位置怎么算：
 *   槽里留一个 0 尺寸锚点（不 portal），它就在卡片的正确位置上。
 *   用锚点的 offsetParent 拿定位上下文（就是 .card），读它的 rect 算按钮坐标。
 *   用 offsetParent 而不是 parentElement 往上找，是因为 portal 之后
 *   按钮的 parentElement 链已经断了（直接挂 body），只有留在原位的锚点还连着卡片。
 *
 * 只算一次 + ResizeObserver 跟随，没有定时器轮询（2.x 的按钮乱跳就是轮询算坐标）。
 */
function DockEntry() {
  const anchorRef = useRef(null);
  // 初始就给一个兜底位置：这样首帧就 portal 出按钮（可见可点），
  // 随后 compute 用真实卡片几何覆盖它。若初始为 null，SSR/jsdom 里永远不 portal，
  // 测试拿不到 .dcui-iconbtn，真机首帧也会闪一下空白。
  const [pos, setPos] = useState({ left: '8px', top: '8px' });

  useEffect(() => {
    if (!createPortal) return undefined;
    let tries = 0;
    const compute = () => {
      const a = anchorRef.current;
      if (!a) return;
      /*
       * 找真正的卡片。
       *
       * 锚点的 offsetParent 是宿主的 .overlayAnchor（position:absolute + height:0），
       * 不是 .card —— 实测 cardCls 就是 "GRgSLq_overlayAnchor"。
       * 直接用它算，height 永远是 0，于是 height 守卫一直不通过、pos 永远是 null、
       * 按钮根本不渲染（diag 里 slot/overlay/btn 全为 null 就是这个原因）。
       *
       * 沿 offsetParent 往上跳过 0 尺寸的中间层，第一个有宽高的才是卡片。
       */
      let card = a.offsetParent || a.parentElement;
      let r = null;
      for (let i = 0; i < 6 && card; i++) {
        if (typeof card.getBoundingClientRect !== 'function') break;
        r = card.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) break;
        card = card.offsetParent;
      }
      if (!card || !r || r.width === 0 || r.height === 0) {
        // 布局还没稳定：下一帧再试，最多 60 帧（约 1 秒）。
        if (tries++ < 60 && typeof requestAnimationFrame === 'function') requestAnimationFrame(compute);
        return;
      }
      // 按钮尺寸 = --dcui-control-h（固定 28px，不再随 density 变）。
      // 从实际元素读更稳：CSS 改了这个值也不会算歪。
      const btnEl = a.parentElement && a.parentElement.querySelector
        ? document.querySelector('.dcui-iconbtn')
        : null;
      const size = (btnEl && btnEl.offsetHeight) || 28;
      const gap = 8;
      // 贴卡片左外侧（侧边栏与输入框之间的空白）；左边放不下就退到卡片内左上。
      let left = r.left - size - gap;
      if (left < 4) left = r.left + gap;
      const top = r.top + r.height / 2 - size / 2;
      const nextLeft = Math.round(left) + 'px';
      const nextTop = Math.round(top) + 'px';
      setPos(prev => (prev && prev.left === nextLeft && prev.top === nextTop ? prev : { left: nextLeft, top: nextTop }));
    };
    // 挂载时卡片可能还没布局完；两帧 rAF + 一次 300ms 兜底把位置校正过来。
    compute();
    let raf1 = 0;
    let raf2 = 0;
    if (typeof requestAnimationFrame === 'function') {
      raf1 = requestAnimationFrame(() => {
        compute();
        raf2 = requestAnimationFrame(compute);
      });
    }
    /*
     * 多时段校正。ResizeObserver 只观察尺寸变化，不观察位置变化 ——
     * 实测卡片尺寸稳定在 100px，但布局从 y=636 移到 y=686 时 RO 不触发，
     * 按钮就停在了旧位置（y=670，比正确值高 64px）。
     * 前 5 秒多算几次把这个窗口盖住，之后靠 resize / RO。
     */
    const settles = [300, 1000, 2000, 5000].map(ms => window.setTimeout(compute, ms));
    window.addEventListener('resize', compute);

    let ro = null;
    const card = (anchorRef.current && (anchorRef.current.offsetParent || anchorRef.current.parentElement)) || null;
    if (card && typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(compute);
      ro.observe(card);
    }
    return () => {
      for (const t of settles) window.clearTimeout(t);
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      window.removeEventListener('resize', compute);
      if (ro) ro.disconnect();
    };
  }, []);

  // 锚点留在槽里（0 尺寸，不参与布局），按钮 portal 出去。
  const anchor = h('div', { ref: anchorRef, className: 'dcui-anchor' });
  const overlay = h('div', {
    className: 'dcui-overlay',
    style: pos ? { left: pos.left, top: pos.top } : undefined,
  }, h(SettingsButton, null));

  if (!createPortal || !pos) return anchor;
  return h(React.Fragment, null, anchor, createPortal(overlay, document.body));
}

// 41-geometry -- geometry diagnostics reported via img beacon

/**
 * 把按钮/浮层的真实几何送到 Host 的 .state/diag.json。
 *
 * 为什么用 <img> 而不是 fetch：CSP 的 connect-src 会拦 fetch，img-src 一般放行同源图片。
 *
 * 结构刻意扁平、每段独立 try：上一版把十几个字段塞进一个大对象，
 * 某一段抛异常就整个函数失败，而外层 catch 静默吞掉 —— 表现是 diag.json 几分钟不更新，
 * 完全看不出哪一步坏了。现在任何一段出错都会写进 out.fatal / out.e<N>，读文件即可定位。
 */
function reportGeometry() {
  const out = { v: 2 };

  const box = el => {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    const r = el.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
  };

  let slot = null;
  let overlay = null;
  let anchorEl = null;
  let btn = null;
  try {
    slot = document.querySelector('.dcui-slot');
    overlay = document.querySelector('.dcui-overlay');
    anchorEl = document.querySelector('.dcui-anchor');
    btn = document.querySelector('.dcui-iconbtn');
    out.slot = box(slot);
    out.overlay = box(overlay);
    out.anchor = box(anchorEl);
    out.btn = box(btn);
  } catch (e) { out.e1 = String(e && e.message); }

  try {
    out.style = overlay && overlay.style ? [overlay.style.left || '', overlay.style.top || ''] : null;
  } catch (e) { out.e2 = String(e && e.message); }

  try {
    // 按钮 portal 后，只有槽里的 .dcui-anchor 还连着卡片；offsetParent 就是 .card。
    const card = anchorEl && anchorEl.offsetParent;
    out.card = box(card);
    out.cardCls = card ? String(card.className || '').slice(0, 40) : 'none';
  } catch (e) { out.e3 = String(e && e.message); }

  try {
    if (btn) {
      const r = btn.getBoundingClientRect();
      const cx = Math.round(r.left + r.width / 2);
      const cy = Math.round(r.top + r.height / 2);
      const top = document.elementFromPoint ? document.elementFromPoint(cx, cy) : null;
      out.hit = top
        ? [top.tagName, String(top.className || '').slice(0, 40), btn === top || (btn.contains && btn.contains(top)), cx, cy]
        : null;
      const cs = window.getComputedStyle ? window.getComputedStyle(btn) : null;
      out.btnStyle = cs ? [cs.backgroundColor, cs.borderRadius, cs.visibility, cs.opacity] : null;
    }
  } catch (e) { out.e4 = String(e && e.message); }

  try {
    // 会话内容的真实类名与颜色：判断模板到底有没有作用到思考块/工具块/代码块上。
    const flow = document.querySelector('[data-chat-flow]');
    if (flow) {
      const seen = [];
      for (const el of flow.querySelectorAll('*')) {
        if (seen.length >= 18) break;
        const cls = String(el.className || '').slice(0, 46);
        // 跳过视觉隐藏元素：宿主把历史消息全部塞进 flow，前十几个都是 Hidden，
        // 只取可见元素才能看到真正渲染出来的那些类名。
        if (!cls || cls.startsWith('dcui-') || cls.includes('Hidden') || cls.includes('visually')) continue;
        const cs = window.getComputedStyle(el);
        seen.push([el.tagName, cls, cs.color, cs.backgroundColor]);
      }
      out.flow = seen;
    }
  } catch (e) { out.e10 = String(e && e.message); }

  try {
    // 会话机制需要的关键钩子：宿主 slot 名、composer 层级、状态行、计时元素。
    const slots = [];
    for (const el of document.querySelectorAll('[data-slot]')) {
      const name = el.getAttribute('data-slot');
      if (name && name.indexOf('conversation') === 0) slots.push(name);
    }
    out.slots = Array.from(new Set(slots)).slice(0, 30);

    const bar = document.querySelector('[data-slot="conversation.composer.bar"]');
    if (bar) {
      const chain = [];
      let n = bar;
      for (let i = 0; i < 6 && n; i++) {
        chain.push([n.tagName, String(n.className || '').slice(0, 50), n.getAttribute('data-slot') || '']);
        n = n.parentElement;
      }
      out.composer = chain;
    }

    // 状态行候选：文本短、子节点少、含状态词的元素
    // 8.1.8 · 性能：原来 document.querySelectorAll('div,span,p') 构造整页 NodeList（上万节点）。
    // 改 TreeWalker + 早停：够 12 个就停，不再囤整棵树的引用。
    const hits = [];
    if (typeof document.createTreeWalker === 'function' && document.body) {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
      let n;
      while (hits.length < 12 && (n = w.nextNode())) {
        const tag = n.tagName;
        if (tag !== 'DIV' && tag !== 'SPAN' && tag !== 'P') continue;
        if (n.children.length > 2) continue;
        const tx = (n.textContent || '').trim();
        if (!tx || tx.length > 40) continue;
        if (/用时|深度求索|思考中|运行中|生成中/.test(tx)) {
          hits.push([tag, String(n.className || '').slice(0, 50), tx.slice(0, 30)]);
        }
      }
    }
    out.status = hits;

    const timers = [];
    for (const el of document.querySelectorAll('[class*="_durationNumber"], [class*="_timeStart"], [class*="_duration"], [class*="_timer"]')) {
      if (timers.length >= 10) break;
      timers.push([el.tagName, String(el.className || '').slice(0, 50), (el.textContent || '').trim().slice(0, 20)]);
    }
    out.timers = timers;
  } catch (e) { out.e11 = String(e && e.message); }

  try {
    const pop = document.querySelector('.dcui-pop');
    if (pop && window.getComputedStyle) {
      const ps = window.getComputedStyle(pop);
      const pr = pop.getBoundingClientRect();
      out.pop = [ps.backgroundColor, ps.borderTopColor, ps.boxShadow === 'none' ? 'none' : 'set', Math.round(pr.width), Math.round(pr.height)];
    }
  } catch (e) { out.e5 = String(e && e.message); }

  try {
    out.watch = [watchState.ticks, watchState.applied, watchState.sheetRules, watchState.lastRev];
  } catch (e) { out.e6 = String(e && e.message); }

  try {
    out.win = [window.innerWidth, window.innerHeight];
    // 8.1.7 · 真机自检三件套（不用 DevTools 也能从 diag.json 看到）：skin 节点、极光背景、正文块描边。
    try {
      const de = document.documentElement;
      const styleEl = document.querySelector('style[data-dcui-skin]');
      const flow = document.querySelector('[data-chat-flow]');
      const resp = document.querySelector('[data-chat-group-part="response"]');
      out.skin = styleEl ? [styleEl.textContent.length, styleEl.sheet ? styleEl.sheet.cssRules.length : -1] : null;
      out.resp = resp ? [window.getComputedStyle(resp).boxShadow, window.getComputedStyle(resp).backgroundColor, String(resp.className || '').slice(0, 40)] : null;
    // 8.3.1 · 三种卡片几何对齐诊断：小白框(context-injection) vs 思考 vs 正文(response)
    try {
      const rect = sel => { const el = document.querySelector(sel); if(!el) return null; const r = el.getBoundingClientRect(); const cs = window.getComputedStyle(el); return [Math.round(r.left), Math.round(r.right), Math.round(r.width), cs.boxSizing, cs.paddingLeft, cs.paddingRight, cs.borderLeftWidth, cs.marginLeft, cs.marginRight, String(el.className||'').slice(0,30)]; };
      out.cardGeo = {
        ctx: rect('[data-context-injection-body]'),
        think: rect('[data-chat-flow] [data-variant="think"]'),
        resp: rect('[data-chat-flow] [data-chat-group-part="response"]'),
        flowItem: rect('[data-chat-flow] [class*="V4vHZW_flowItem"]'),
        // 9.0.3 · 正文内层白框探针：response 的第一个子元素（AssistantMarkdown.root）
        respInner: rect('[data-chat-flow] [data-chat-group-part="response"] > [data-slot] > div'),
        ctxFlow: rect('[data-chat-flow] [data-chat-flow-kind="context"]')
      };
    } catch (e) { out.e13 = String(e && e.message); }
    } catch (e) { out.e12 = String(e && e.message); }
  } catch (e) { out.e7 = String(e && e.message); }

  try {
    // 设置到底有没有落到 DOM 上，看这几个属性最直接。
    const de = document.documentElement;
    out.html = {
      theme: de.getAttribute('data-dcui-theme'),
      body: de.getAttribute('data-dcui-body'),
      leading: de.getAttribute('data-dcui-leading'),
      code: de.getAttribute('data-dcui-code'),
      bubble: de.getAttribute('data-dcui-bubble'),
      lane: de.getAttribute('data-dcui-lane'),
      msg: de.getAttribute('data-dcui-msg'),
      codeStyle: de.getAttribute('data-dcui-code-style'),
      bubbleStyle: de.getAttribute('data-dcui-bubble-style'),
      font: de.getAttribute('data-dcui-font'),
      shadow: de.getAttribute('data-dcui-shadow'),
      motion: de.getAttribute('data-dcui-motion'),
      offscreen: de.getAttribute('data-dcui-offscreen'),
      cardGap: de.getAttribute('data-dcui-card-gap'),
      cardTint: de.getAttribute('data-dcui-card-tint'),
      cardRadius: de.getAttribute('data-dcui-card-radius'),
    };
    // 顺带把关键计算值报上来，确认属性真的改变了样式。
    // 必须读 body：模板的变量覆盖写在 html[data-dcui-theme] body 上，
    // 读 documentElement 只能拿到 :root 的默认值，会误判成"覆盖没生效"。
    const cs = window.getComputedStyle ? window.getComputedStyle(document.body) : null;
    if (cs) {
      out.computed = {
        accent: cs.getPropertyValue('--dcui-accent').trim(),
        // 这两个是判断"色板覆盖到底有没有生效"的直接证据：
        // 如果 theme 已设置但 staticNeutral500 仍是宿主原值，说明覆盖被 body 自己的声明压住了。
        staticNeutral500: cs.getPropertyValue('--dsw-static-neutral-500').trim(),
        staticBlue500: cs.getPropertyValue('--dsw-static-blue-500').trim(),
        bodyFs: cs.getPropertyValue('--dcui-body-fs').trim(),
        leading: cs.getPropertyValue('--dcui-leading-normal').trim(),
        codeFs: cs.getPropertyValue('--dcui-code-fs').trim(),
        bubbleRadius: cs.getPropertyValue('--dcui-bubble-radius').trim(),
        laneMax: cs.getPropertyValue('--dcui-lane-max').trim(),
        cardGap: cs.getPropertyValue('--dcui-card-gap').trim(),
        cardTint: cs.getPropertyValue('--dcui-card-tint').trim(),
        cardRadius: cs.getPropertyValue('--dcui-card-radius-scale').trim(),
      };
    }
  } catch (e) { out.e9 = String(e && e.message); }

  try {
    const img = new Image();
    // 9.9.10：URL 超长会被 Node 的 maxHeaderSize(16KB) 挡掉 → /api/diag 静默失败。编码前 >5000 先丢大字段。
    let payload = JSON.stringify(out);
    if (payload.length > 5000) { delete out.flow; delete out.slots; payload = JSON.stringify(out); }
    if (payload.length > 5000) payload = JSON.stringify({ v: out.v, truncated: true });
    img.src = '/dsh-cursor-ui/api/diag?d=' + encodeURIComponent(payload) + '&t=' + Date.now();
  } catch (e) { out.e8 = String(e && e.message); }
}

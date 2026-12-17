// 30-clocks -- 块级 + 轮次计时（7.32.0 重写：时间戳驱动 + 持久化 + 全量计时 + 轮次总计）
//
// 成熟机制：
//   1. 时间戳驱动：记录 startedAt，显示 = now - startedAt（不累加）→ 切走再回来差值天然正确
//   2. 持久化：localStorage dsh-cursor-ui:clocks，按块 key 存 { s, e, turn }
//      → 会话切换（DOM 卸载）后回来仍能算出真实经过时间（所有会话常驻计时）
//   3. 全量计时：所有 [data-chat-flow] [data-state] 块都计时，不再靠关键词猜「等待类」
//   4. 轮次总计：每个 turn 尾部（turn-tail）追加「用时 X」，汇总该轮所有块
//   5. MutationObserver + rAF 合并；只有存在 running 块时才开 250ms tick

const CLOCK_CLASS = 'dcui-block-clock';
const TURN_CLOCK_CLASS = 'dcui-turn-total';
const CLOCKS_KEY = 'dsh-cursor-ui:clocks';
const CLOCK_SCOPE = '[data-chat-flow] [data-state]';

function readClocks() {
  try {
    const o = JSON.parse(localStorage.getItem(CLOCKS_KEY) || '{}');
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch (error) { return {}; }
}

function writeClocks(store) {
  try {
    const keys = Object.keys(store);
    if (keys.length > 400) {
      keys.sort((a, b) => (store[b].s || 0) - (store[a].s || 0));
      for (const k of keys.slice(400)) delete store[k];
    }
    localStorage.setItem(CLOCKS_KEY, JSON.stringify(store));
  } catch (error) { /* 隐私模式 */ }
}

/** 块的稳定标识：优先 data-chat-anchor-key（会话内稳定），否则退到 flow-key / group-key。 */
function anchorOf(el) {
  const holder = el.closest('[data-chat-anchor-key]') || el.closest('[data-chat-flow-key]') || el.closest('[data-chat-group-key]');
  if (!holder) return '';
  return holder.getAttribute('data-chat-anchor-key') || holder.getAttribute('data-chat-flow-key') || holder.getAttribute('data-chat-group-key') || '';
}

function turnOf(el) {
  const holder = el.closest('[data-chat-turn]');
  return holder ? (holder.getAttribute('data-chat-turn') || '') : '';
}

function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const zh = document.documentElement.getAttribute('data-dcui-clock-fmt') === 'zh';
  if (total < 60) return zh ? total + '秒' : total + 's';
  const m = Math.floor(total / 60);
  const s = total % 60;
  return zh ? m + '分' + s + '秒' : m + 'm' + String(s).padStart(2, '0') + 's';
}

function ensureBadge(el, cls, extra) {
  for (const child of el.children) {
    if (child.classList && child.classList.contains(cls)) return child;
  }
  const badge = document.createElement('span');
  badge.className = extra ? cls + ' ' + extra : cls;
  badge.setAttribute('aria-hidden', 'true');
  el.appendChild(badge);
  return badge;
}

function paintClock(el, ms, done) {
  const badge = ensureBadge(el, CLOCK_CLASS);
  const text = formatClock(ms);
  if (badge.textContent !== text) badge.textContent = text;
  if (done && badge.getAttribute('data-done') !== '1') badge.setAttribute('data-done', '1');
  if (!done && badge.getAttribute('data-done') === '1') badge.removeAttribute('data-done');
}

function startClocks() {
  const active = new Set();
  let tickTimer = 0;
  let scanFrame = 0;
  let mo = null;
  // 用 window.setTimeout 合并（不用 rAF：jsdom/测试环境里 rAF 的 this 绑定不可靠）

  const keyOf = (el, index, seen) => {
    const anchor = anchorOf(el) || ('idx-' + index);
    const kind = el.getAttribute('data-variant') || el.getAttribute('data-chat-flow-kind') || 'x';
    const base = anchor + '|' + kind;
    const n = (seen[base] = (seen[base] || 0) + 1);
    return base + '|' + n;
  };

  const paintTurnTotals = (store, now) => {
    const totals = new Map();
    for (const key of Object.keys(store)) {
      const rec = store[key];
      if (!rec || typeof rec.s !== 'number' || !rec.turn) continue;
      const t = totals.get(rec.turn) || { minS: rec.s, maxE: rec.s, running: false };
      if (rec.s < t.minS) t.minS = rec.s;
      const end = typeof rec.e === 'number' ? rec.e : now;
      if (end > t.maxE) t.maxE = end;
      if (typeof rec.e !== 'number') t.running = true;
      totals.set(rec.turn, t);
    }
    for (const tail of document.querySelectorAll('[data-chat-flow-kind="turn-tail"]')) {
      const holder = tail.closest('[data-chat-turn]') || tail;
      const turn = holder.getAttribute('data-chat-turn') || tail.getAttribute('data-chat-turn') || '';
      const t = turn ? totals.get(turn) : null;
      // 7.33.0：优先用宿主原生文案（button[data-turn-process] 的「已完成，用时 X」），
      // 这样上下两处显示的是同一个数字、同一套文案；取不到才退回自己算的块时间差。
      const n = tail.getAttribute('data-turn-tail') || '';
      const hostBtn = n ? document.querySelector('button[data-turn-process="' + n + '"]') : null;
      const hostText = hostBtn ? (hostBtn.textContent || '').trim() : '';
      const hostOk = /用时/.test(hostText);
      if (!t && !hostOk) continue;
      const badge = ensureBadge(tail, TURN_CLOCK_CLASS, CLOCK_CLASS);
      const text = hostOk ? hostText : ('用时 ' + formatClock(t.maxE - t.minS));
      if (badge.textContent !== text) badge.textContent = text;
      const running = t ? t.running : false;
      if (running) badge.removeAttribute('data-done'); else badge.setAttribute('data-done', '1');
    }
  };

  const scan = () => {
    const store = readClocks();
    const now = Date.now();
    let dirty = false;
    const seen = {};
    const blocks = document.querySelectorAll(CLOCK_SCOPE);
    for (let i = 0; i < blocks.length; i++) {
      const el = blocks[i];
      const key = keyOf(el, i, seen);
      const running = el.getAttribute('data-state') === 'running';
      let rec = store[key];
      if (running) {
        if (!rec || typeof rec.s !== 'number') { rec = store[key] = { s: now }; dirty = true; }
        const turn = turnOf(el);
        if (turn && rec.turn !== turn) { rec.turn = turn; dirty = true; }
        el.setAttribute('data-clock-key', key);
        active.add(el);
        paintClock(el, now - rec.s, false);
      } else {
        if (rec && typeof rec.s === 'number') {
          if (typeof rec.e !== 'number') { rec.e = now; dirty = true; }
          paintClock(el, rec.e - rec.s, true);
        }
        active.delete(el);
      }
    }
    paintTurnTotals(store, now);
    if (dirty) writeClocks(store);
    if (active.size > 0 && !tickTimer) tickTimer = window.setInterval(tick, 250);
    if (active.size === 0 && tickTimer) { window.clearInterval(tickTimer); tickTimer = 0; }
  };

  const tick = () => {
    if (active.size === 0) { if (tickTimer) { window.clearInterval(tickTimer); tickTimer = 0; } return; }
    const store = readClocks();
    const now = Date.now();
    let dirty = false;
    for (const el of Array.from(active)) {
      if (!el.isConnected) { active.delete(el); continue; }
      const key = el.getAttribute('data-clock-key') || '';
      const rec = key ? store[key] : null;
      if (!rec || typeof rec.s !== 'number') { active.delete(el); continue; }
      if (el.getAttribute('data-state') !== 'running') {
        if (typeof rec.e !== 'number') { rec.e = now; dirty = true; }
        paintClock(el, rec.e - rec.s, true);
        active.delete(el);
        continue;
      }
      paintClock(el, now - rec.s, false);
    }
    paintTurnTotals(store, now);
    if (dirty) writeClocks(store);
    if (active.size === 0 && tickTimer) { window.clearInterval(tickTimer); tickTimer = 0; }
  };

  const schedule = () => {
    if (scanFrame) return;
    scanFrame = setTimeout(() => { scanFrame = 0; scan(); }, 16);
  };

  scan();

  const root = document.querySelector('[data-chat-flow]') || document.body;
  // MutationObserver 两种注入环境都要能用：测试里可能只注入 window.MutationObserver 或只注入裸名
  const MO = (typeof window.MutationObserver === 'function') ? window.MutationObserver
    : (typeof MutationObserver === 'function' ? MutationObserver : null);
  if (MO && root) {
    mo = new MO(schedule);
    mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state'] });
  }

  return () => {
    if (tickTimer) window.clearInterval(tickTimer);
    if (scanFrame) clearTimeout(scanFrame);
    if (mo) mo.disconnect();
    active.clear();
  };
}

// 说明：皮肤软替换（startSkinWatch）在 40-skin-watch.js，不在本文件。

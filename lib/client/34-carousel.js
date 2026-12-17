// 34-carousel -- 主题轮播：定时自动切换 5 套模板（像屏保），独立 localStorage，不进设置体系
// 7.19.0：计时器挪到常驻层 startCarousel（50-entry 调）——原来 interval 在 SettingsCarousel 里，
// 关面板（Popover 卸载 children）就 clearInterval，所谓「屏保」其实只在面板开着时转。

const CAROUSEL_KEY = 'dsh-cursor-ui:carousel';
const THEMES = ['cursor','codex','claude','gemini','default'];

// 常驻轮播：每 300ms 看一眼 localStorage 的 carousel 配置；到点了就切下一套模板。
// 改的是「设置」（写 localStorage settings + 同步 DOM data-dcui-theme），并广播 dcui:theme-cycled
// 让 23-settings 的 value 跟着更新（否则面板显示旧 theme、下次 update 还会写回旧值）。
function startCarousel() {
  if (typeof window === 'undefined' || typeof window.setInterval !== 'function' || window.__dcuiCarouselStarted) return;
  window.__dcuiCarouselStarted = true;
  let last = 0;
  window.setInterval(() => {
    try {
      const o = JSON.parse(localStorage.getItem(CAROUSEL_KEY) || '{}');
      if (!o || !o.on) return;
      const ms = Math.max(1500, Number(o.ms) || 5000);
      const now = Date.now();
      if (now - last < ms) return;
      last = now;
      const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      const cur = (raw && raw.theme) || 'default';
      const next = (Math.max(0, THEMES.indexOf(cur)) + 1) % THEMES.length;
      const theme = THEMES[next];
      localStorage.setItem(LS_KEY, JSON.stringify(Object.assign({}, raw || {}, { theme: theme })));
      const node = document.documentElement;
      if (theme === 'default') node.removeAttribute('data-dcui-theme'); else node.setAttribute('data-dcui-theme', theme);
      window.dispatchEvent(new window.CustomEvent('dcui:theme-cycled', { detail: { theme: theme } }));
    } catch (error) { /* 隐私模式 */ }
  }, 300);
}

function SettingsCarousel({ value, update }) {
  const [on, setOn] = useState(false);
  const [ms, setMs] = useState(5000);

  useEffect(() => {
    try { const o = JSON.parse(localStorage.getItem(CAROUSEL_KEY) || '{}'); if (typeof o.on === 'boolean') setOn(o.on); if (typeof o.ms === 'number') setMs(o.ms); } catch (error) { /* 默认 */ }
  }, []);

  const toggle = () => {
    const next = !on; setOn(next);
    try { localStorage.setItem(CAROUSEL_KEY, JSON.stringify({ on: next, ms })); } catch (error) { /* 隐私模式 */ }
  };
  const setIntervalMs = v => {
    const n = Math.max(1500, Number(v) || 5000); setMs(n);
    try { localStorage.setItem(CAROUSEL_KEY, JSON.stringify({ on, ms: n })); } catch (error) { /* 隐私模式 */ }
  };

  return h('div', null,
    h('div', { className: 'dcui-group-title' }, '主题轮播'),
    h('div', { className: 'dcui-row' },
      h('span', null, on ? ('播放中 · ' + String((value && value.theme) || 'default')) : '已停止'),
      h('button', { type: 'button', className: 'dcui-chip' + (on ? ' dcui-box-open' : ''), onClick: toggle }, on ? '⏸ 停止' : '▶ 轮播')),
    on ? h('div', { className: 'dcui-row' },
      h('span', null, '间隔(ms)'),
      h('input', { type: 'number', className: 'dcui-preset-input', min: '1500', step: '500', value: ms,
        'aria-label': '轮播间隔', onChange: e => setIntervalMs(e.target.value) })) : null
  );
}

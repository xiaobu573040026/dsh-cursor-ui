// 43-theme-time -- 按时段自动切主题（白天 cursor / 夜间 claude）
//
// 与主题轮播互斥：轮播开着时本机制不生效（轮播优先）。
// 独立 localStorage：dsh-cursor-ui:themeByTime（on / off），不进设置体系（不投影属性）。

const THEME_TIME_KEY = 'dsh-cursor-ui:themeByTime';

function themeTimeOn() {
  try { return localStorage.getItem(THEME_TIME_KEY) === 'on'; } catch (error) { return false; }
}

function startThemeByTime() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  if (window.__dcuiThemeTimeStarted) return () => {};
  window.__dcuiThemeTimeStarted = true;

  const apply = () => {
    if (!themeTimeOn()) return;
    try {
      const car = JSON.parse(localStorage.getItem(CAROUSEL_KEY) || '{}');
      if (car && car.on) return; // 轮播优先
    } catch (error) { /* 忽略 */ }
    const hour = new Date().getHours();
    const want = (hour >= 6 && hour < 18) ? 'cursor' : 'claude';
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (error) { raw = null; }
    const cur = (raw && raw.theme) || 'default';
    if (cur === want) return;
    try { localStorage.setItem(LS_KEY, JSON.stringify(Object.assign({}, raw || {}, { theme: want }))); } catch (error) { /* 隐私模式 */ }
    document.documentElement.setAttribute('data-dcui-theme', want);
    window.dispatchEvent(new window.CustomEvent('dcui:theme-cycled', { detail: { theme: want } }));
  };

  apply();
  const timer = window.setInterval(apply, 60000);
  return () => { window.clearInterval(timer); window.__dcuiThemeTimeStarted = false; };
}

function SettingsThemeTime() {
  const [on, setOn] = useState(themeTimeOn());
  const toggle = () => {
    const next = !on;
    setOn(next);
    try { localStorage.setItem(THEME_TIME_KEY, next ? 'on' : 'off'); } catch (error) { /* 隐私模式 */ }
  };
  return h('div', { className: 'dcui-row' },
    h('span', null, '按时段切主题'),
    h(Switch, { checked: on, onChange: toggle, label: '按时段切主题' }));
}

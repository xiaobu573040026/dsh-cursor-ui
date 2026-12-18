// 31-recent -- 最近使用：按真实操作时间记录最近调整的 5 个键（6.9.0 从 diff 近似升级）

const RECENT_KEY = 'dsh-cursor-ui:recent';
const RECENT_MAX = 5;

function readRecent() {
  try { const raw = localStorage.getItem(RECENT_KEY); const a = raw ? JSON.parse(raw) : [];
    return Array.isArray(a) ? a.filter(k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(DEFAULTS, k)).slice(0, RECENT_MAX) : []; }
  catch (error) { return []; }
}
function writeRecent(keys) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(keys.slice(0, RECENT_MAX))); } catch (error) { /* 隐私模式 */ }
}

function SettingsRecent({ value, update }) {
  const [recent, setRecent] = useState(readRecent);
  // 监听 update 广播的真实变更键：最新在前、去重、最多 5（不再用 diff 近似）
  useEffect(() => {
    const onChanged = e => {
      const keys = e.detail && Array.isArray(e.detail.keys) ? e.detail.keys : [];
      if (!keys.length) return;
      // 7.13.0：批量操作（>2 个键：全部恢复默认、随机预设、情景模式）不写最近使用——
      // 否则「最近使用」被整批重置键刷满，不再是「最近单独调过的那几个」。
      if (keys.length > 2) return;
      const next = [...keys.filter(k => Object.prototype.hasOwnProperty.call(DEFAULTS, k)), ...readRecent().filter(k => !keys.includes(k))]
        .filter((k, i, arr) => arr.indexOf(k) === i).slice(0, RECENT_MAX);
      writeRecent(next); setRecent(next);
    };
    window.addEventListener('dcui:key-changed', onChanged);
    return () => window.removeEventListener('dcui:key-changed', onChanged);
  }, []);
  // 7.15.0：最近使用组是动态渲染的（tag 只在 open 时跑一次）→ 变化时让 48 重新 tag+apply。
  useEffect(() => {
    window.dispatchEvent(new window.CustomEvent('dcui:recent-change'));
  }, [recent]);

  if (!recent.length) return null;
  // 7.15.0：扁平返回（标题/行直接成为 panel.children）。原先包在一个 div 里，
  // 48 apply 的折叠循环只看 panel.children 的 .dcui-group-title → 点标题折叠不生效。
  return [
    h('div', { key: '__recent_title', className: 'dcui-group-title' }, '最近使用',
      // 7.13.0：一键清空最近使用（不想看这些记录时）
      h('button', {
        type: 'button',
        className: 'dcui-chip',
        'data-label': '清空最近使用',
        style: { marginLeft: '6px' },
        onClick: e => {
          if (e && e.stopPropagation) e.stopPropagation();
          // 7.14.0：7.13.0 点击还在冒泡到 26-search 的组标题折叠监听 → folded 里留下「最近使用清空」垃圾，顺手清掉。
          try { const f = readFolded(); if (f.has('最近使用清空')) { f.delete('最近使用清空'); writeFolded(f); } } catch (error) { /* 隐私模式 */ }
          writeRecent([]); setRecent([]);
        },
      }, '清空')),
    recent.map(key => h('div', { className: 'dcui-row', key: key },
      h('span', null, (KEY_LABELS[key] || key) + ' = ' + showValue(value[key])),
      h('button', { type: 'button', className: 'dcui-chip', 'data-label': '重置 ' + (KEY_LABELS[key] || key),
        onClick: () => update({ [key]: DEFAULTS[key] }) }, '重置'))),
  ];
}
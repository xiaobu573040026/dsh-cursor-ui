// 33-snapshot -- 会话快照：记住进入面板时的设置，面板内一键回退（零侵入 update）

const SESSION_KEY = 'dsh-cursor-ui:session-snapshot';

function SettingsSnapshot({ value, update }) {
  const [snap, setSnap] = useState(null);
  const [msg, setMsg] = useState('');
  // 面板打开时抓一次快照（value 稳定后才抓，避免首帧空值）
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      setSnap(raw ? JSON.parse(raw) : null);
    } catch (error) { setSnap(null); }
  }, []);
  const capture = () => {
    const copy = Object.assign({}, value); delete copy.widths;
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(copy)); } catch (error) { /* 隐私模式 */ }
    setSnap(copy); setMsg('✓ 已记录当前设置为基准');
    setTimeout(() => setMsg(''), 1800);
  };
  const revert = () => {
    if (!snap) { setMsg('还没有基准快照'); setTimeout(() => setMsg(''), 1800); return; }
    const clean = {};
    for (const key of Object.keys(DEFAULTS)) {
      if (key in snap && typeof snap[key] === typeof DEFAULTS[key]) clean[key] = snap[key];
    }
    update(clean);
    setMsg('✓ 已回退 ' + Object.keys(clean).length + ' 项');
    setTimeout(() => setMsg(''), 1800);
  };
  const changed = snap ? Object.keys(DEFAULTS).filter(k => value[k] !== snap[k]).length : 0;
  return h('div', null,
    h('div', { className: 'dcui-group-title' }, '会话快照'),
    h('div', { className: 'dcui-row' },
      h('span', null, snap ? ('基准 · 已改 ' + changed + ' 项') : '基准 · 未记录'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: capture }, '记录基准'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: revert }, '回退')),
    msg ? h('p', { className: 'dcui-hint' }, msg) : null
  );
}

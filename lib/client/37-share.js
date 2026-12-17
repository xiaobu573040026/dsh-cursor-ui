// 37-share -- 主题分享链接：把与默认不同的设置编码进 URL hash，一键分享/应用
// 轻量分享（URL）与 30-io 文件备份互补；只编码 diff，通常几百字符。

const SHARE_HASH = '#dcui=';

function encodeSettings(value) {
  const diff = {};
  for (const key of Object.keys(DEFAULTS)) {
    if (value[key] !== DEFAULTS[key]) diff[key] = value[key];
  }
  const json = JSON.stringify(diff);
  // UTF-8 安全的 base64url
  const bytes = new TextEncoder().encode(json);
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeSettings(hash) {
  if (!hash || hash.indexOf(SHARE_HASH) !== 0) return null;
  try {
    let s = hash.slice(SHARE_HASH.length).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    // 类型白名单：只接受 DEFAULTS 中存在的键且类型一致
    const clean = {};
    for (const key of Object.keys(obj)) {
      if (key in DEFAULTS && typeof obj[key] === typeof DEFAULTS[key]) clean[key] = obj[key];
    }
    return clean;
  } catch (error) { return null; }
}

function SettingsShare({ value, update }) {
  const [msg, setMsg] = useState('');
  const flash = text => { setMsg(text); setTimeout(() => setMsg(''), 2000); };
  useEffect(() => {
    // 打开面板时若 URL 带分享 hash，询问式应用（直接应用并提示，可再撤销到快照）
    if (typeof window === 'undefined') return;
    const patch = decodeSettings(window.location.hash || '');
    if (!patch || !Object.keys(patch).length) return;
    update(patch);
    flash('✓ 已从分享链接应用 ' + Object.keys(patch).length + ' 项');
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (error) { /* 忽略 */ }
  }, []);

  const makeLink = async () => {
    const code = encodeSettings(value);
    const url = window.location.origin + window.location.pathname + SHARE_HASH + code;
    try { await navigator.clipboard.writeText(url); flash('✓ 分享链接已复制'); }
    catch (error) { flash('复制失败，可手动从地址栏取'); window.location.hash = SHARE_HASH + code; }
  };
  const pasteLink = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const patch = decodeSettings(text);
      if (!patch || !Object.keys(patch).length) { flash('剪贴板里没有有效的分享链接'); return; }
      update(patch);
      flash('✓ 已应用分享链接 ' + Object.keys(patch).length + ' 项');
    } catch (error) { flash('读取剪贴板失败，请用手动粘贴导入'); }
  };
  return h('div', null,
    h('div', { className: 'dcui-group-title' }, '主题分享'),
    h('div', { className: 'dcui-row' }, h('span', null, '分享当前主题'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: makeLink }, '🔗 复制链接'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: pasteLink }, '📥 粘贴应用')),
    msg ? h('p', { className: 'dcui-hint' }, msg) : null
  );
}

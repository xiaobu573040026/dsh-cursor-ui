// 26-search -- 设置面板搜索 + 分组折叠 + 已调整项清单

/** 折叠状态：组标题文本数组，持久化在 localStorage。 */
const FOLD_KEY = 'dsh-cursor-ui:folded';
function readFolded() {
  try {
    const list = JSON.parse(localStorage.getItem(FOLD_KEY) || '[]');
    return new Set(Array.isArray(list) ? list.filter(item => typeof item === 'string') : []);
  } catch (error) { return new Set(); }
}

function writeFolded(set) {
  try { localStorage.setItem(FOLD_KEY, JSON.stringify(Array.from(set))); } catch (error) { /* 隐私模式 */ }
}

/** 英文 key 的同义词：输入 accent 也能找到「强调色」行。 */
const SEARCH_ALIAS = {
  accent: '强调色', radius: '圆角', font: '字体', width: '宽度', color: '颜色', size: '字号',
  padding: '内边距', pad: '内边距', shadow: '阴影', hover: '悬停', italic: '斜体', weight: '字重',
  code: '代码', table: '表格', quote: '引用', list: '列表', heading: '标题', image: '图片',
  img: '图片', link: '链接', scrollbar: '滚动条', spacing: '间距', gap: '间距', border: '边框',
  bg: '背景', background: '背景', line: '行高', leading: '行高', indent: '缩进',
};

/** 多词 AND：空格分隔，每个词都要在行文本里出现；英文词走别名表。 */
function matchSearch(text, q) {
  if (!q) return true;
  const lower = String(text || '').toLowerCase();
  return q.split(/\s+/).filter(Boolean).every(term => {
    if (lower.includes(term)) return true;
    const alias = SEARCH_ALIAS[term];
    if (alias && lower.includes(alias)) return true;
    const k = Object.keys(KEY_LABELS).find(k => k.toLowerCase() === term); return !!k && lower.includes(String(KEY_LABELS[k]).toLowerCase());
  });
}

/** 搜索 + 折叠统一在这里改 display，不动 vnode。 */
function applyPanelView(panel, q) {
  // A3 固化(7.0.0)：非搜索态的 display 全部交给 48-panel-tabs 管，
  // 这里只在搜索态(q 非空)做行级过滤，两者互斥不打架。
  if (!q) return;
  const folded = readFolded();
  const hide = el => { el.style.display = 'none'; };
  const show = el => { el.style.display = ''; };
  let title = null;
  let groupVisible = false;
  let anyHit = false;
  const flush = () => {
    if (!title) return;
    const name = (title.textContent || '').trim();
    if (q) { if (groupVisible) show(title); else hide(title); }
    else show(title);
    title.setAttribute('data-dcui-folded', folded.has(name) ? '1' : '0');
  };
  for (const el of panel.children) {
    if (el.classList.contains('dcui-group-title')) { flush(); title = el; groupVisible = false; continue; }
    const name = title ? (title.textContent || '').trim() : '';
    const closed = !q && folded.has(name);
    if (el.classList.contains('dcui-sep')) { if (q || closed) hide(el); else show(el); continue; }
    if (el.classList.contains('dcui-search')) { show(el); continue; }
    if (el.classList.contains('dcui-row')) {
      const hit = matchSearch(el.textContent || '', q);
      if (hit && !closed) { show(el); groupVisible = true; anyHit = true; } else hide(el);
      continue;
    }
    // 搜索态只保留「行 / 组标题 / 搜索框 / 面板头 / 已调整清单」，其余（提示文案）隐藏，避免搜索结果里夹着无关说明。
    if (el.classList.contains('dcui-pop-head') || el.classList.contains('dcui-changed') || el.classList.contains('dcui-panel-tabs') || el.classList.contains('dcui-nav')) { show(el); continue; }
    if (q) { hide(el); continue; }
    if (closed) hide(el); else show(el);
  }
  flush();
  // 搜索无命中时给一句提示，避免面板一片空白。
  const empty = panel.querySelector('.dcui-search-empty');
  if (empty) empty.style.display = q && !anyHit ? 'block' : 'none';
}

function SettingsSearch({ open }) {
  const [query, setQuery] = useState('');
  // 7.8.0：搜索命中计数（q 非空时显示 N 项匹配）
  const [hits, setHits] = useState(0);
  const box = useRef(null);
  // 打开面板时自动聚焦搜索框（惯例：打开即能打字过滤）。
  useEffect(() => { if (open && box.current) box.current.focus(); }, [open]);
  // 7.5.0：切 tab 时清空搜索框——否则输入框残留搜索词、内容却已不按搜索过滤。
  useEffect(() => {
    const onView = e => {
      const d = e.detail || {};
      // 7.9.0：退出搜索（Esc / 再点 🔍 / 切 tab）也要清空 query——7.6.0 只处理了 tab，
      // Esc 退出搜索后输入框残留搜索词（与 7.5.0 同类的不一致）。
      if (d.tab || d.search === false) setQuery('');
    };
    window.addEventListener('dcui:view-change', onView);
    return () => window.removeEventListener('dcui:view-change', onView);
  }, []);
  useEffect(() => {
    if (!open) return;
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    const q = query.trim().toLowerCase();
    applyPanelView(panel, q);
    // 7.8.0：计数必须在 applyPanelView 之后——此时匹配行的 display 才是最终态。
    // 只数 applyPanelView 实际管的行（panel 直属 .dcui-row）；嵌套的（如工作区内部）它不碰，不能混进计数。
    const count = q ? Array.from(panel.children).filter(el => el.classList && el.classList.contains('dcui-row') && el.style.display !== 'none').length : 0;
    setHits(count);
    const onClick = event => {
      // 搜索态下不改折叠：否则清空搜索后分组会突然折叠（写入的 folded 在 q 非空时又不起作用）。
      if (q) return;
      const target = event.target;
      // 7.14.0：点组标题里的按钮（如「最近使用」的「清空」）不算折叠——7.13.0 清空点一下把「最近使用清空」写进 folded。
      if (target && target.closest && target.closest('button, input, select, textarea')) return;
      const title = target && target.closest ? target.closest('.dcui-group-title') : null;
      if (!title || !panel.contains(title)) return;
      const name = (title.textContent || '').trim();
      const folded = readFolded();
      if (folded.has(name)) folded.delete(name); else folded.add(name);
      writeFolded(folded);
      // 7.7.0：display 归 48-panel-tabs 的 apply 写（applyPanelView 在 q 空时直接 return）。
      window.dispatchEvent(new CustomEvent('dcui:fold-change'));
    };
    panel.addEventListener('click', onClick);
    return () => panel.removeEventListener('click', onClick);
  }, [query, open]);
  // 搜索结果键盘导航：↓/↑ 在可见 .dcui-row 间移动，Enter 触发该行第一个控件。
  const navigate = delta => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    const rows = Array.from(panel.querySelectorAll('.dcui-row')).filter(el => el.style.display !== 'none' && el.offsetParent !== null);
    if (!rows.length) return;
    let idx = rows.findIndex(el => el.classList.contains('dcui-search-focus'));
    rows.forEach(el => el.classList.remove('dcui-search-focus'));
    idx = idx < 0 ? (delta > 0 ? 0 : rows.length - 1) : (idx + delta + rows.length) % rows.length;
    const target = rows[idx];
    target.classList.add('dcui-search-focus');
    if (target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
  };
  const activate = () => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    const row = panel.querySelector('.dcui-row.dcui-search-focus');
    if (!row) return;
    const btn = row.querySelector('button, select, input');
    if (btn && btn.click) btn.click();
  };
  const onSearchKey = event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); navigate(1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); navigate(-1); }
    else if (event.key === 'Enter') { event.preventDefault(); activate(); }
    // 7.71.0 分级 Esc 见下方 dcui:esc-claim 监听（React 委托与 20-popover 同层，stopPropagation 挡不住，用可取消事件契约）。
  };
  // 7.71.0 分级 Esc：面板收到 Esc 时广播 dcui:esc-claim；搜索框有内容 → 消费（清空，面板不关）。
  useEffect(() => {
    const onClaim = event => {
      const input = box.current;
      if (input && (input.value || query)) {
        event.preventDefault();
        setQuery('');
        window.dispatchEvent(new CustomEvent('dcui:searching', { detail: { q: '' } }));
      }
    };
    window.addEventListener('dcui:esc-claim', onClaim);
    return () => window.removeEventListener('dcui:esc-claim', onClaim);
  }, [query]);
  // 7.71.0 字母重入：焦点离开搜索框后按任意字母 → 回到搜索框并续打（面板内找设置的最快路径）。
  useEffect(() => {
    const onType = event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (!/^[a-zA-Z]$/.test(event.key)) return;
      const el = event.target;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      const panel = document.querySelector('.dcui-pop');
      if (!panel || !box.current) return;
      event.preventDefault();
      const next = (box.current.value || '') + event.key;
      setQuery(next);
      window.dispatchEvent(new CustomEvent('dcui:searching', { detail: { q: next } }));
      box.current.focus();
    };
    document.addEventListener('keydown', onType);
    return () => document.removeEventListener('keydown', onType);
  }, []);
  const foldAll = fold => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    const names = Array.from(panel.querySelectorAll('.dcui-group-title')).map(el => (el.textContent || '').trim()).filter(Boolean);
    writeFolded(fold ? new Set(names) : new Set());
    applyPanelView(panel, query.trim().toLowerCase());
    // 7.7.0：非搜索态折叠由 48-panel-tabs 的 apply 应用，必须通知它重算 display。
    window.dispatchEvent(new CustomEvent('dcui:fold-change'));
  };
  return h('div', { className: 'dcui-search' },
    h('input', {
      ref: box,
      type: 'search',
      className: 'dcui-search-input',
      placeholder: '搜索设置（空格分隔多个词，如 字号 暗色）',
      'aria-label': '搜索设置',
      value: query,
      onChange: event => {
        setQuery(event.target.value);
        window.dispatchEvent(new CustomEvent('dcui:searching', { detail: { q: event.target.value } }));
      },
      onKeyDown: onSearchKey,
    }),
    h('div', { className: 'dcui-search-tools' },
      // 7.17.0：搜索态不显示折叠按钮——搜索态折叠只写 folded、退出搜索才生效，点了像没反应。
      query.trim() ? null : h('button', { type: 'button', className: 'dcui-chip', onClick: () => foldAll(false) }, '展开全部'),
      query.trim() ? null : h('button', { type: 'button', className: 'dcui-chip', onClick: () => foldAll(true) }, '折叠全部'),
      query.trim() ? h('span', { className: 'dcui-search-count' }, hits + ' 项匹配') : null),
    h('div', { className: 'dcui-search-empty' }, '没有匹配的设置'));
}

/** 已调整项：列出与 DEFAULTS 不同的键，支持逐个恢复默认。 */
function SettingsChanged({ value, update }) {
  const [open, setOpen] = useState(false);
  const total = Object.keys(DEFAULTS).length;
  const keys = Object.keys(DEFAULTS).filter(key => value[key] !== DEFAULTS[key]);
  if (!keys.length) {
    return h('p', { className: 'dcui-hint' }, '已调整 0 / ' + total + ' 项（全部为标准值）· v' + VERSION);
  }
  return h('div', { className: 'dcui-changed' },
    h('button', {
      type: 'button',
      className: 'dcui-chip',
      'aria-expanded': open ? 'true' : 'false',
      onClick: () => setOpen(v => !v),
    }, '已调整 ' + keys.length + ' / ' + total + ' 项 · v' + VERSION + (open ? ' ▴' : ' ▾')),
    open ? h('div', { className: 'dcui-changed-list' },
      keys.map(key => h('div', { className: 'dcui-changed-row', key: key },
        h('code', { title: key }, KEY_LABELS[key] || key),
        h('span', null, showValue(value[key]) + ' → ' + showValue(DEFAULTS[key])),
        h('button', {
          type: 'button',
          className: 'dcui-chip',
          'data-label': '恢复 ' + key,
          onClick: () => update({ [key]: DEFAULTS[key] }),
        }, '恢复'),
      )),
      // 7.10.0：一键把已调整项全部恢复默认（原来只能逐项点「恢复」）。
      h('button', {
        type: 'button',
        className: 'dcui-chip',
        'data-label': '全部恢复默认',
        onClick: () => {
          const patch = {};
          for (const key of keys) patch[key] = DEFAULTS[key];
          update(patch);
        },
      }, '全部恢复默认')) : null);
}

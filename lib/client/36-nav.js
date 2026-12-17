// 36-nav -- 分组快速跳转栏：面板顶部渲染组标题 chip，点击滚动到对应分组
// 6.8.0：与 Tab 工作区联动——聚焦当前分类的分组，另给「全部」chip 恢复完整目录。纯 DOM 操作，不改 vnode。

function SettingsNav({ open }) {
  const [groups, setGroups] = useState([]); // [{ title, cat }]
  const [active, setActive] = useState('');
  const [scope, setScope] = useState('all'); // 'all' 或某个分类 id
  // 面板打开后扫描一次组标题及其分类标记（workspace 的 data-ws-cat）
  useEffect(() => {
    if (!open) return undefined;
    const id = setTimeout(() => {
      const panel = document.querySelector('.dcui-pop');
      if (!panel) return;
      const list = Array.from(panel.querySelectorAll('.dcui-group-title'))
        .map(el => ({ title: (el.textContent || '').trim(), cat: el.getAttribute('data-ws-cat') || '' }))
        .filter(x => x.title);
      setGroups(list);
    }, 0);
    return () => clearTimeout(id);
  }, [open]);
  // 分类切换时把跳转栏聚焦到该分类；主标签回全部
  useEffect(() => {
    const onTab = e => {
      const tab = e.detail && e.detail.tab;
      setScope(tab && tab !== 'main' ? tab : 'all');
      // 重新扫一次分类标记：打开时打标可能尚未完成（两者都是 setTimeout 0）
      const panel = document.querySelector('.dcui-pop');
      if (panel) setGroups(Array.from(panel.querySelectorAll('.dcui-group-title'))
        .map(el => ({ title: (el.textContent || '').trim(), cat: el.getAttribute('data-ws-cat') || '' }))
        .filter(x => x.title));
    };
    window.addEventListener('dcui:tab-changed', onTab);
    return () => window.removeEventListener('dcui:tab-changed', onTab);
  }, []);

  const jump = title => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    setActive(title);
    // 目标分组可能被分类标签隐藏（display:none 时 offsetTop=0，滚动无效）。
    // 先广播让工作区切到能显示该组的分类，等一帧过滤完成后再滚动定位。
    window.dispatchEvent(new CustomEvent('dcui:jump-to', { detail: { title } }));
    setTimeout(() => {
      const target = Array.from(panel.querySelectorAll('.dcui-group-title'))
        .find(el => (el.textContent || '').trim() === title);
      if (!target || target.style.display === 'none') return;
      const top = target.offsetTop - panel.offsetTop;
      panel.scrollTo({ top: Math.max(0, top - 6), behavior: 'smooth' });
    }, 30);
  };

  if (!groups.length) return null;
  const shown = scope === 'all' ? groups : groups.filter(g => g.cat === scope || g.cat === 'other');
  return h('div', { className: 'dcui-nav' },
    h('div', { className: 'dcui-nav-title' }, '快速跳转' + (scope === 'all' ? '' : ' · 当前分类')),
    h('div', { className: 'dcui-nav-chips' },
      h('button', {
        key: '__all', type: 'button',
        className: 'dcui-chip dcui-nav-chip' + (scope === 'all' ? ' dcui-box-open' : ''),
        'data-label': '显示全部分组', onClick: () => setScope('all')
      }, '全部'),
      shown.map(g => h('button', {
        key: g.title, type: 'button',
        className: 'dcui-chip dcui-nav-chip' + (active === g.title ? ' dcui-box-open' : ''),
        'data-label': '跳转到 ' + g.title, onClick: () => jump(g.title)
      }, g.title)))
  );
}
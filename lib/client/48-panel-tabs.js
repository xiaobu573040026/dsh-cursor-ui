// 48-panel-tabs -- 悬浮窗选项卡版控制器：单一 display 写入者，消灭平铺与显示状态冲突
// 6 个主 tab + 搜索模式；每个分组按标题归入一个 pane，同一时刻只显示一个。

const PANES = [
  { id: 'preset', name: '预设' },
  { id: 'style', name: '样式' },
  { id: 'layout', name: '排版' },
  { id: 'fun', name: '趣味' },
  { id: 'tools', name: '工具' },
  { id: 'advanced', name: '高级' },
];
// 分组标题关键字 -> pane id（顺序敏感：先匹配更具体的）
// 顺序敏感：先精确专属，后宽泛兜底。advanced 只收精确词，避免把细节类分组抢走。
const PANE_MATCH = [
  ['preset', ['预设风格方案','我的方案','方案快照','最近使用','主题分享','情景模式']],
  ['tools', ['会话机制','性能','运行状态','诊断','成熟机制','方案文件','快捷键','方案导入','方案导出']],
  ['fun', ['好玩设定','主题轮播','标题渐变','盲盒','骰子']],
  ['advanced', ['高级','自定义 CSS','恢复默认']],
  ['layout', ['会话样式','排版细节','排版补充','细节补充','段落','标题']],
  ['style', ['全局皮肤','样式方案','文字微调','元素微调','字体与配色','细节与美化','小布样式方案','颜色细节','字重与阴影','卡片层次']],
];

function paneOf(text) {
  for (const [id, words] of PANE_MATCH) if (words.some(w => text.includes(w))) return id;
  return 'style'; // 未命中归样式，保证任何分组都有归属，不丢项
}

// 7.4.0：记住上次停留的 tab，打开面板时恢复，不必每次重新点。
const TAB_MEMO_KEY = 'dsh-cursor-ui:panel-tab';
function readMemoTab() {
  try {
    const saved = localStorage.getItem(TAB_MEMO_KEY);
    if (saved && PANES.some(p => p.id === saved)) return saved;
  } catch (error) { /* 隐私模式 */ }
  return 'preset';
}

function SettingsPanelTabs({ open }) {
  const [active, setActive] = useState(readMemoTab);
  const [searching, setSearching] = useState(false);
  const lastTab = useRef('preset');
  const rowRef = useRef(null);
  // 左右箭头：按 PANES 顺序循环切换 tab；搜索态先退回普通 tab 再移动。
  const shift = dir => {
    const order = PANES.map(p => p.id);
    const cur = searching ? lastTab.current : active;
    let i = order.indexOf(cur);
    if (i < 0) i = 0;
    const next = order[(i + dir + order.length) % order.length];
    // 统一走 view-change：与点击 tab 同一路径（26-search 据此清空搜索词）。
    window.dispatchEvent(new CustomEvent('dcui:view-change', { detail: { tab: next } }));
  };
  // 扫描面板直属节点，按 group-title 给每段打 data-pane；工作区自身整体归 preset。
  const tag = useCallback(() => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    const nodes = Array.from(panel.children);
    // 工作区容器（含预设 tab 与预设列表）整体归 preset
    for (const node of nodes) {
      if (node.classList && node.classList.contains('dcui-ws')) { node.setAttribute('data-pane', 'preset'); continue; }
      if (node.classList && (node.classList.contains('dcui-pop-head') || node.classList.contains('dcui-nav') || node.classList.contains('dcui-panel-tabs'))) continue;
      node.removeAttribute('data-pane');
    }
    // 按 group-title 分段打标
    const titles = Array.from(panel.querySelectorAll('.dcui-group-title'));
    for (const title of titles) {
      if (title.closest && title.closest('.dcui-ws')) continue; // 工作区自己的标题已整体归 preset
      const container = title.parentElement;
      if (!container) continue;
      const pane = paneOf((title.textContent || '').trim());
      let node = title;
      while (node && node !== container) {
        if (node.classList && node.classList.contains('dcui-group-title') && node !== title) break;
        node.setAttribute && node.setAttribute('data-pane', pane);
        node = node.nextElementSibling;
      }
    }
  }, []);
  // 唯一的 display 写入者
  const apply = useCallback(() => {
    const panel = document.querySelector('.dcui-pop');
    if (!panel) return;
    panel.setAttribute('data-active-pane', searching ? 'search' : active);
    if (searching) return; // 搜索态 display 全权交给 26-search 做行级过滤
    for (const node of panel.querySelectorAll('[data-pane]')) {
      node.style.display = (node.getAttribute('data-pane') === active) ? '' : 'none';
    }
    // 7.7.0 折叠也归这里：7.0.0 起 applyPanelView 在 q 空时直接 return，
    // 非搜索态的「折叠全部/展开全部」和点组标题都失效。按 folded 组名隐藏组内节点。
    const folded = readFolded();
    let group = '';
    for (const node of panel.children) {
      if (node.classList && node.classList.contains('dcui-group-title')) {
        group = (node.textContent || '').trim();
        node.setAttribute('data-dcui-folded', folded.has(group) ? '1' : '0');
        continue; // 组标题不折叠
      }
      if (node.getAttribute('data-pane') === active && folded.has(group)) node.style.display = 'none';
    }
  }, [active, searching]);
  // 7.7.0：折叠状态变更（折叠全部 / 展开全部 / 点击组标题）→ 重新 apply。
  useEffect(() => {
    if (!open) return undefined;
    const onFold = () => apply();
    window.addEventListener('dcui:fold-change', onFold);
    return () => window.removeEventListener('dcui:fold-change', onFold);
  }, [open, apply]);
  // 7.15.0：最近使用组动态出现/消失 → 重新 tag + apply（否则新节点没 data-pane、折叠也不生效）。
  useEffect(() => {
    if (!open) return undefined;
    const onRecent = () => { tag(); apply(); };
    window.addEventListener('dcui:recent-change', onRecent);
    return () => window.removeEventListener('dcui:recent-change', onRecent);
  }, [open, tag, apply]);
  useEffect(() => {
    if (!open) return undefined;
    const id = setTimeout(() => {
      tag(); apply();
      // 7.8.0：切 tab / 进出搜索后回到面板顶部，避免停在长列表中间看不见新内容开头。
      const panel = document.querySelector('.dcui-pop');
      if (panel) panel.scrollTop = 0;
    }, 0);
    // 注：未打 data-pane 的分组（如「最近使用」）是全局常显工具，不属于任何 pane，
    // apply 只遍历 [data-pane]，天然不隐藏它们——这是有意的，不是孤儿。
    return () => clearTimeout(id);
  }, [open, tag, apply]);
  // 监听视图意图：tab 切换 / 搜索 / 跳转，全部归一到 active+searching
  useEffect(() => {
    const onView = e => {
      const d = e.detail || {};
      if (d.search !== undefined) {
        if (d.search) { lastTab.current = active; setSearching(true); }
        else { setSearching(false); setActive(lastTab.current); }
        return;
      }
      if (d.tab && PANES.some(p => p.id === d.tab)) {
        setSearching(false); setActive(d.tab); lastTab.current = d.tab;
      }
    };
    window.addEventListener('dcui:view-change', onView);
    return () => window.removeEventListener('dcui:view-change', onView);
  }, [active]);
  // 记住当前 tab：非搜索态变化时写入，下次打开面板直接恢复。
  useEffect(() => {
    if (searching) return;
    try { localStorage.setItem(TAB_MEMO_KEY, active); } catch (error) { /* 隐私模式 */ }
  }, [active, searching]);
  // 键盘 ←/→ 也能切 tab（聚焦输入控件时不拦截，避免影响输入）。
  useEffect(() => {
    if (!open) return undefined;
    const onKey = e => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); shift(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); shift(1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, active, searching]);
  // 7.6.0：搜索态按 Esc 先退出搜索（不关面板）；再按一次才走 20-popover 的关闭。
  useEffect(() => {
    if (!open || !searching) return undefined;
    const onEsc = e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('dcui:view-change', { detail: { search: false } }));
    };
    window.addEventListener('keydown', onEsc, true);
    return () => window.removeEventListener('keydown', onEsc, true);
  }, [open, searching]);
  // 选中 tab 滚入可视区：横滑栏里的当前项始终可见，配合左右箭头。
  useEffect(() => {
    const row = rowRef.current;
    if (!row || searching) return;
    const btn = row.querySelector('[data-pane-tab="' + active + '"]');
    if (btn && btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active, searching]);
  // 搜索兼容：旧的 dcui:searching 也转成视图意图
  useEffect(() => {
    const onSearch = e => window.dispatchEvent(new CustomEvent('dcui:view-change', { detail: { search: !!(e.detail && e.detail.q && e.detail.q.trim()) } }));
    window.addEventListener('dcui:searching', onSearch);
    return () => window.removeEventListener('dcui:searching', onSearch);
  }, []);

  return h('div', { className: 'dcui-panel-tabs' },
    h('button', { type: 'button', className: 'dcui-tab-arrow', 'data-label': '上一个选项卡',
      'aria-label': '上一个选项卡', onClick: () => shift(-1) }, '‹'),
    h('div', { className: 'dcui-panel-tabs-row', ref: rowRef },
      h('button', {
        key: '__search', type: 'button', className: 'dcui-chip dcui-panel-tab' + (searching ? ' dcui-box-open' : ''),
        'data-label': '搜索', onClick: () => window.dispatchEvent(new CustomEvent('dcui:view-change', { detail: { search: !searching } }))
      }, '🔍'),
      PANES.map(p => h('button', {
        key: p.id, type: 'button',
        'data-pane-tab': p.id,
        className: 'dcui-chip dcui-panel-tab' + (!searching && active === p.id ? ' dcui-box-open' : ''),
        'data-label': '切换到 ' + p.name,
        onClick: () => window.dispatchEvent(new CustomEvent('dcui:view-change', { detail: { tab: p.id } }))
      }, p.name))),
    h('button', { type: 'button', className: 'dcui-tab-arrow', 'data-label': '下一个选项卡',
      'aria-label': '下一个选项卡', onClick: () => shift(1) }, '›'));
}
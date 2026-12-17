// 41-workspace-ui -- Tab 工作区 UI：主标签「小布样式方案」+ 分类标签 + 分类过滤

function SettingsWorkspace({ open, value, update }) {
  const [tab, setTab] = useState('main');
  // 搜索态用 ref 同步给过滤函数：搜索期间分类过滤必须让位给搜索结果（A3 固化）
  const searchingRef = useRef(false);
  const [customTabs, setCustomTabs] = useState(() => {
    const saved = wsRead(WS_TABS_KEY, DEFAULT_TABS);
    // 迁移：旧版空数组 / 未知 id 脏数据都要恢复默认，否则 TAB_CATEGORIES[k].name 渲染白屏
    const valid = Array.isArray(saved) ? saved.filter(k => k in TAB_CATEGORIES) : [];
    return valid.length ? valid : DEFAULT_TABS.slice();
  });
  const [userPresets, setUserPresets] = useState(() => wsRead(WS_PRESET_KEY, {}));
  const [presetName, setPresetName] = useState('');
  const [msg, setMsg] = useState('');
  const [activeScheme, setActiveScheme] = useState(''); // 当前激活方案名
  const schemeBase = useRef(null); // 应用方案时的值快照，用于检测微调
  const [tuned, setTuned] = useState(false); // 是否在方案基础上微调过
  const flashTimer = useRef(null);
  const flash = text => {
    setMsg(text);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setMsg(''), 2000);
  };
  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  // 分类过滤：给面板内每个分组节点打 data-ws-cat，按当前 tab 显示/隐藏。不改 vnode。
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      const panel = document.querySelector('.dcui-pop');
      if (!panel) return;
      // 递归找所有分组标题；对每个标题，把它所在容器内的连续节点段打上分类。
      const titles = Array.from(panel.querySelectorAll('.dcui-group-title'));
      for (const title of titles) {
        // 关键：工作区自己的标题（预设风格方案/我的方案）不参与分类过滤，
        // 否则主标签时会被 applyFilter 一并隐藏，导致整页空白。
        if (title.closest && title.closest('.dcui-ws')) continue;
        const container = title.parentElement;
        if (!container) continue;
        const text = (title.textContent || '').trim();
        let cat = 'other';
        for (const key of Object.keys(TAB_CATEGORIES)) {
          if (TAB_CATEGORIES[key].match.some(m => text.includes(m))) { cat = key; break; }
        }
        // 从标题本人开始，向后遍历兄弟直到下一个 dcui-group-title，整段打标
        let node = title;
        while (node && node !== container) {
          if (node.classList && node.classList.contains('dcui-group-title')) {
            // 遇到下一个组标题就停（保留它自己的分类由它那轮处理）
            if (node !== title) break;
          }
          node.setAttribute && node.setAttribute('data-ws-cat', cat);
          node = node.nextElementSibling;
        }
      }
      applyFilter(panel, tab);
    }, 0);
    return () => clearTimeout(id);
  }, [open, tab]);

  // A3 固化(7.0.0)：外层显示由 48-panel-tabs 统一管，工作区不再写 display。
  // 保留空函数以兼容调用点，避免误改外层 pane 的显示状态。
  const applyFilter = () => {};

  const switchTab = t => {
    setTab(t); setMsg('');
    // 广播分类切换：36-nav 据此把跳转栏聚焦到当前分类（A3 固化）
    window.dispatchEvent(new CustomEvent('dcui:tab-changed', { detail: { tab: t } }));
  };
  // 7.2.0：预设改为单一选项框后，卡片 hover 预览不再适用，移除死代码。
  const applyBuiltin = key => {
    const p = BUI_PRESETS[key];
    if (!p) return;
    applyPreset(p.patch, value, update);
    const snap={}; for(const k of Object.keys(DEFAULTS)) snap[k]= (k in p.patch)?p.patch[k]:DEFAULTS[k];
    schemeBase.current=snap; setActiveScheme(p.name); setTuned(false);
    flash('已应用 ' + p.name);
  };

  const saveUser = () => {
    const name = presetName.trim();
    if (!name) { flash('请先填写方案名'); return; }
    const all = wsRead(WS_PRESET_KEY, {});
    const snap = {}; for (const k of Object.keys(DEFAULTS)) snap[k] = value[k];
    all[name] = snap; wsWrite(WS_PRESET_KEY, all);
    setUserPresets(all); setPresetName(''); setActiveScheme(name); schemeBase.current=snap; setTuned(false);
    flash('已保存 ' + name + (tuned ? '（基于微调）' : ''));
  };
  const loadUser = name => {
    const snap = wsRead(WS_PRESET_KEY, {})[name];
    if (!snap) { flash('方案不存在'); return; }
    applyPreset(snap, value, update); flash('已加载 ' + name);
  };
  const delUser = name => {
    const all = wsRead(WS_PRESET_KEY, {}); delete all[name];
    wsWrite(WS_PRESET_KEY, all); setUserPresets(all); flash('已删除 ' + name);
  };
  const addTab = key => {
    if (customTabs.includes(key)) return;
    if (customTabs.length >= MAX_TABS) { flash('标签最多 ' + MAX_TABS + ' 个'); return; }
    const next = [...customTabs, key]; setCustomTabs(next); wsWrite(WS_TABS_KEY, next);
  };
  const delTab = key => {
    const next = customTabs.filter(k => k !== key); setCustomTabs(next); wsWrite(WS_TABS_KEY, next);
    if (tab === key) switchTab('main');
  };

  // 检测方案微调：value 偏离方案基准即标记 tuned（A3 固化：不靠文字提示，靠状态）
  useEffect(() => {
    if (!schemeBase.current || !activeScheme) return;
    const base = schemeBase.current;
    const drift = Object.keys(DEFAULTS).some(k => value[k] !== base[k]);
    if (drift !== tuned) setTuned(drift);
  }, [value, activeScheme]);
  // 7.18.0：恢复默认（value 回到 DEFAULTS 全等）后清掉「当前方案」显示——
  // 否则 select 还挂着旧方案名，还显示「当前方案：X（已微调）」，与实际全默认不符。
  useEffect(() => {
    if (!activeScheme) return;
    if (Object.keys(DEFAULTS).every(k => value[k] === DEFAULTS[k])) {
      setActiveScheme(''); schemeBase.current = null; setTuned(false);
    }
  }, [value, activeScheme]);
  // 搜索时暂停分类过滤：让搜索能看到所有分组的结果
  useEffect(() => {
    const onSearch = e => {
      const panel = document.querySelector('.dcui-pop');
      if (!panel) return;
      // 搜索显示状态由 48-panel-tabs 通过 dcui:view-change 统一管理，这里不写 display。
    };
    window.addEventListener('dcui:searching', onSearch);
    return () => window.removeEventListener('dcui:searching', onSearch);
  }, [tab]);
  // 快捷键 1-5 切预设（29-keys 广播 dcui:preset）
  useEffect(() => {
    const onPreset = e => {
      const key = e.detail && e.detail.key;
      const p = BUI_PRESETS[key];
      if (p) { applyPreset(p.patch, value, update); flash('已应用 ' + p.name); switchTab('main'); }
    };
    window.addEventListener('dcui:preset', onPreset);
    return () => window.removeEventListener('dcui:preset', onPreset);
  }, [value, update]);
  // 快速跳转联动：目标组被分类过滤隐藏时，自动切到它所属分类再滚动（A3 固化）
  useEffect(() => {
    const onJump = e => {
      const title = e.detail && e.detail.title;
      if (!title) return;
      // 工作区自己的标题只在 main 标签渲染，必须先切回 main 再滚动
      if (title === '预设风格方案' || title === '我的方案 · 保存/备份/恢复') {
        switchTab('main');
        setTimeout(() => {
          const panel = document.querySelector('.dcui-pop');
          const t = panel && Array.from(panel.querySelectorAll('.dcui-group-title'))
            .find(el => (el.textContent || '').trim() === title);
          if (t) panel.scrollTo({ top: Math.max(0, t.offsetTop - panel.offsetTop - 6), behavior: 'smooth' });
        }, 30);
        return;
      }
      let targetCat = 'other';
      for (const key of Object.keys(TAB_CATEGORIES)) {
        if (TAB_CATEGORIES[key].match.some(m => title.includes(m))) { targetCat = key; break; }
      }
      if (targetCat === 'other') return; // 其他组留在原分类，不强切
      if (!customTabs.includes(targetCat)) {
        const next = [...customTabs, targetCat];
        setCustomTabs(next); wsWrite(WS_TABS_KEY, next);
      }
      switchTab(targetCat);
      flash('已切换到 ' + TAB_CATEGORIES[targetCat].name);
    };
    window.addEventListener('dcui:jump-to', onJump);
    return () => window.removeEventListener('dcui:jump-to', onJump);
  }, [customTabs]);
  const unusedTabs = Object.keys(TAB_CATEGORIES).filter(k => !customTabs.includes(k));
  return h('div', { className: 'dcui-ws' },
    msg ? h('p', { key: '__flash', className: 'dcui-flash' }, msg) : null,
    h('div', { className: 'dcui-ws-tabs' },
      h('button', { type: 'button', className: 'dcui-chip' + (tab === 'main' ? ' dcui-box-open' : ''), onClick: () => switchTab('main') }, '小布样式方案'),
      customTabs.map(k => h('span', { key: k, className: 'dcui-ws-tab' },
        h('button', { type: 'button', className: 'dcui-chip' + (tab === k ? ' dcui-box-open' : ''), onClick: () => switchTab(k) }, TAB_CATEGORIES[k].name),
        h('button', { type: 'button', className: 'dcui-chip dcui-ws-x', 'data-label': '删除标签', onClick: () => delTab(k) }, '×'))),
      unusedTabs.length ? h('button', { type: 'button', className: 'dcui-chip', onClick: () => addTab(unusedTabs[0]) }, '+') : null
    ),
    tab === 'main' ? h('div', { className: 'dcui-ws-main' },
      activeScheme ? h('p', { className: 'dcui-hint' }, '当前方案：' + activeScheme + (tuned ? '（已微调 · 可保存为新方案）' : '')) : null,
      h('div', { className: 'dcui-group-title' }, '预设风格方案'),
      // 7.2.0：预设风格合并到单一选项框（下拉），一行选择，不再平铺卡片/按钮，省空间。
      h('div', { className: 'dcui-row dcui-preset-pick' },
        h('span', null, '预设风格'),
        h(Select, {
          value: activeScheme || '', label: '选择预设风格',
          options: [
            { value: '', label: '— 选择 —' },
            ...Object.keys(BUI_PRESETS).map(key => ({ value: BUI_PRESETS[key].name, label: BUI_PRESETS[key].name })),
          ],
          onChange: name => {
            const key = Object.keys(BUI_PRESETS).find(k => BUI_PRESETS[k].name === name);
            if (key) applyBuiltin(key);
          },
        }),
        // 7.12.0：🎲 随机换一套预设（排除当前方案，避免点了看不出变化）。
        h('button', {
          type: 'button',
          className: 'dcui-chip',
          'data-label': '随机预设',
          title: '随机换一套预设方案',
          onClick: () => {
            const pool = Object.keys(BUI_PRESETS).filter(k => BUI_PRESETS[k].name !== activeScheme);
            const key = pool[Math.floor(Math.random() * pool.length)] || Object.keys(BUI_PRESETS)[0];
            if (key) applyBuiltin(key);
          },
        }, '🎲')),
      activeScheme ? h('p', { className: 'dcui-hint dcui-preset-desc' },
        (Object.keys(BUI_PRESETS).find(k => BUI_PRESETS[k].name === activeScheme) &&
          BUI_PRESETS[Object.keys(BUI_PRESETS).find(k => BUI_PRESETS[k].name === activeScheme)].desc) || '') : null,
      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '我的方案 · 保存/备份/恢复'),
      h('div', { className: 'dcui-row' },
        h('input', { className: 'dcui-preset-input', placeholder: '方案名', 'aria-label': '方案名', value: presetName, onChange: e => setPresetName(e.target.value) }),
        h('button', { type: 'button', className: 'dcui-chip', onClick: saveUser }, '保存当前')),
      Object.keys(userPresets).map(name => h('div', { className: 'dcui-row', key: name },
        h('span', null, name),
        h('button', { type: 'button', className: 'dcui-chip', onClick: () => loadUser(name) }, '恢复'),
        h('button', { type: 'button', className: 'dcui-chip', onClick: () => delUser(name) }, '删'))),
    ) : h('div', { className: 'dcui-ws-sub' },
      h('p', { className: 'dcui-hint' }, TAB_CATEGORIES[tab].name + ' · 点「小布样式方案」返回'),
    ),
  );
}

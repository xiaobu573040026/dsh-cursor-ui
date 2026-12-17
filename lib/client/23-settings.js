// 23-settings -- settings button and panel

/**
 * 设置按钮 + 面板。
 *
 * 面板只放"改完立刻看得见"的项。每一条都对应一处真实的视觉/性能变化：
 *   模板      -> 四套平台设计语言的整体基线
 *   全局皮肤  -> 浮层阴影 / 字体族（整个 DSH 界面）
 *   会话样式  -> 正文/代码字号、行高、气泡、列宽、间距、代码块与气泡材质
 *   会话机制  -> 输入框形态、状态指示、计时样式、动效强度与总开关
 *   性能      -> 离屏行跳过渲染
 *
 * 分组原则：全局皮肤 = 整副外壳；会话样式/机制 = 只影响会话页。
 * 不放进来的：面板自身的圆角、过渡动效 —— 那些改了几乎看不出，属于凑数。
 */
function SettingsButton() {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(readLocal);
  /**
   * 两个竞态/副作用的坑，都在这里躲掉：
   * 1) 用户在 GET 返回前点了开关，权威值回来会覆盖他刚做的选择 —— touched 拦住。
   * 2) 副作用不能写在 setValue 的 updater 里：React 严格模式会把 updater 跑两次，
   *    那样每次点击都会 POST 两遍。副作用放在 updater 外面，latest 提供当前值。
   */
  const touched = useRef(false);
  const latest = useRef(value);
  const [resetArmed, setResetArmed] = useState(false); // 7.11.0 恢复默认二次确认
  useEffect(() => {
    let alive = true;
    // 首帧先按本地值投影，零等待（属性必须马上到位，否则样式要等 fetch 回来才生效）。
    project(readLocal());
    loadSettings().then(next => {
      // touched 之后不再覆盖：用户已经动过开关，远端值可能是过期的。
      // project 必须和 setValue 一起被拦住 —— 只拦 setValue 会让属性被旧值写回。
      if (!alive || touched.current) return;
      latest.current = next;
      setValue(next);
      project(next);
    });
    return () => { alive = false; };
  }, []);
  // 7.19.0 常驻轮播改了 theme → 同步 value（否则面板显示旧主题、下次 update 写回旧 theme）。
  useEffect(() => { const onCycled = () => { const next = readLocal(); latest.current = next; setValue(next); }; window.addEventListener('dcui:theme-cycled', onCycled); return () => window.removeEventListener('dcui:theme-cycled', onCycled); }, []);
  const update = useCallback(patch => {
    touched.current = true;
    const next = merge(latest.current, patch);
    latest.current = next;
    setValue(next);
    void saveSettings(next);
    // A3 固化：广播实际改动的键，供 31-recent 按操作时间记录（非 diff 近似）
    window.dispatchEvent(new CustomEvent('dcui:key-changed', { detail: { keys: Object.keys(patch) } }));
  }, []);

  usePanelShortcuts(open, update);
  const seg = (key, options) => h(Seg, {
    value: value[key],
    options,
    onChange: next => update({ [key]: next }),
  });

  return h('div', { className: 'dcui-slot', ref: anchor },
    h('button', {
      type: 'button',
      className: 'dcui-iconbtn',
      'data-state': open ? 'active' : 'idle',
      'aria-haspopup': 'dialog',
      'aria-expanded': open ? 'true' : 'false',
      'data-label': '插件设置',
      onClick: () => setOpen(v => !v),
    }, h(Icon, { path: ICON_GEAR })),
    h(Popover, { anchor: anchor, open: open, onClose: () => setOpen(false) },
      h(PopHead, { title: '插件设置', onClose: () => setOpen(false) }),
      h(SettingsPanelTabs, { open: open }), h(SettingsNav, { open: open }),

      h(SettingsWorkspace, { open: open, value: value, update: update }), h(SettingsSearch, { open: open }),
      h(SettingsChanged, { value: value, update: update }),

      h('p', { className: 'dcui-hint' }, '快捷键：1-5 切预设风格 · / 搜索'),
      h('div', { className: 'dcui-group-title' }, '小布样式方案'),
      h('p', { className: 'dcui-hint' }, '整体风格基底固定为「小布样式方案」；不同风格请到顶部「小布样式方案」标签一键切换预设。'),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '全局皮肤'),
      h('div', { className: 'dcui-row' },
        h('span', null, '浮层阴影'),
        seg('shadow', [{ value: 'none', label: '无' }, { value: 'normal', label: '标准' }, { value: 'strong', label: '重' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '字体'),
        seg('font', [{ value: 'sans', label: '无衬线' }, { value: 'normal', label: '标准' }, { value: 'serif', label: '衬线' }, { value: 'mono', label: '等宽' }])),

      h('div', { className: 'dcui-sep' }),
      h(SettingsFine, { value: value, update: update }),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '会话样式'),
      h('div', { className: 'dcui-row' },
        h('span', null, '正文字号'),
        seg('body', [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '行高'),
        seg('leading', [{ value: 'tight', label: '紧凑' }, { value: 'normal', label: '标准' }, { value: 'loose', label: '宽松' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '代码字号'),
        seg('code', [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '气泡圆角'),
        seg('bubble', [{ value: 'sm', label: '小' }, { value: 'md', label: '中' }, { value: 'lg', label: '胶囊' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '对话宽度'),
        seg('lane', [{ value: 'narrow', label: '窄' }, { value: 'normal', label: '标准' }, { value: 'wide', label: '宽' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '消息间距'),
        seg('msg', [{ value: 'tight', label: '紧凑' }, { value: 'normal', label: '标准' }, { value: 'loose', label: '宽松' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '代码块'),
        seg('codeStyle', [{ value: 'filled', label: '填充' }, { value: 'normal', label: '标准' }, { value: 'outlined', label: '描边' }, { value: 'flat', label: '贴边' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '气泡'),
        seg('bubbleStyle', [{ value: 'filled', label: '填充' }, { value: 'normal', label: '标准' }, { value: 'outlined', label: '描边' }, { value: 'plain', label: '无框' }])),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '字体与配色'),
      h('div', { className: 'dcui-row' },
        h('span', null, '会话背景'),
        seg('bg', [{ value: 'normal', label: '标准' }, { value: 'paper', label: '纸白' }, { value: 'slate', label: '浅灰蓝' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '正文颜色'),
        seg('ink', [{ value: 'normal', label: '标准' }, { value: 'ink', label: '墨黑' }, { value: 'soft', label: '柔灰' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '用户气泡背景'),
        seg('userBg', [{ value: 'normal', label: '标准' }, { value: 'tint', label: '淡蓝' }, { value: 'solid', label: '实心蓝' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '用户气泡文字'),
        seg('userInk', [{ value: 'normal', label: '标准' }, { value: 'ink', label: '墨黑' }, { value: 'light', label: '白' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '用户气泡字号'),
        seg('userFs', [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '用户气泡字体'),
        seg('userFont', [{ value: 'normal', label: '标准' }, { value: 'serif', label: '衬线' }, { value: 'mono', label: '等宽' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '文字对比度'),
        seg('contrast', [{ value: 'normal', label: '标准' }, { value: 'crisp', label: '清晰' }])),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '细节与美化'),
      h('div', { className: 'dcui-row' },
        h('span', null, '强调色'),
        seg('accent', [{ value: 'normal', label: '标准', color: 'var(--dcui-accent)' }, { value: 'violet', label: '紫', color: 'rgb(124, 92, 255)' }, { value: 'green', label: '绿', color: 'rgb(16, 122, 87)' }, { value: 'amber', label: '琥珀', color: 'rgb(180, 120, 0)' }, { value: 'rose', label: '玫红', color: 'rgb(190, 42, 96)' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '链接样式'),
        seg('link', [{ value: 'normal', label: '标准' }, { value: 'plain', label: '无下划线' }, { value: 'bold', label: '加粗' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '表格样式'),
        seg('table', [{ value: 'normal', label: '标准' }, { value: 'grid', label: '网格' }, { value: 'plain', label: '无斑马' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '标题字号'),
        seg('title', [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '气泡宽度'),
        seg('bubbleMax', [{ value: 'narrow', label: '窄' }, { value: 'normal', label: '标准' }, { value: 'wide', label: '宽' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '代码换行'),
        h(Switch, { checked: value.codeWrap === 'on', onChange: next => update({ codeWrap: next ? 'on' : 'off' }), label: '代码换行' })),
      h('div', { className: 'dcui-row' },
        h('span', null, '选区色'),
        seg('selection', [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '滚动条'),
        seg('scrollbar', [{ value: 'normal', label: '标准' }, { value: 'thin', label: '细' }, { value: 'hidden', label: '隐藏' }])),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '排版细节'),
      h('div', { className: 'dcui-row' },
        h('span', null, '圆角'),
        seg('radius', [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }, { value: 'xl', label: '特大' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '引用块'),
        seg('quote', [{ value: 'normal', label: '标准' }, { value: 'plain', label: '无框' }, { value: 'bar', label: '色条' }, { value: 'filled', label: '填底' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '表头'),
        seg('thead', [{ value: 'normal', label: '标准' }, { value: 'tinted', label: '着色' }, { value: 'bold', label: '粗线' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '列表标记'),
        seg('marker', [{ value: 'normal', label: '标准' }, { value: 'circle', label: '空心圆' }, { value: 'arrow', label: '箭头' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '粗体'),
        seg('emph', [{ value: 'normal', label: '标准' }, { value: 'highlight', label: '高亮' }, { value: 'underline', label: '下划线' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '代码高度'),
        seg('codeMax', [{ value: 'normal', label: '不限' }, { value: '420', label: '420' }, { value: '640', label: '640' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '隐藏计时'),
        h(Switch, { checked: value.hideClock === 'on', onChange: next => update({ hideClock: next ? 'on' : 'off' }), label: '隐藏计时' })),
      h('div', { className: 'dcui-row' },
        h('span', null, '隐藏状态条'),
        h(Switch, { checked: value.hideStatus === 'on', onChange: next => update({ hideStatus: next ? 'on' : 'off' }), label: '隐藏状态条' })),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '会话机制'),
      h('div', { className: 'dcui-row' },
        h('span', null, '输入框'),
        seg('composer', [{ value: 'normal', label: '标准' }, { value: 'outline', label: '描边' }, { value: 'glow', label: '光晕' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '状态指示'),
        seg('status', [{ value: 'normal', label: '标准' }, { value: 'dot', label: '圆点' }, { value: 'bar', label: '进度条' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '计时'),
        seg('timer', [{ value: 'normal', label: '标准' }, { value: 'mono', label: '等宽' }, { value: 'pill', label: '胶囊' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '动效强度'),
        seg('fx', [{ value: 'normal', label: '标准' }, { value: 'rich', label: '丰富' }])),
      h('div', { className: 'dcui-row' },
        h('span', null, '动效'),
        h(Switch, { checked: value.motion !== 'off', onChange: next => update({ motion: next ? 'on' : 'off' }), label: '动效' })),
      h('p', { className: 'dcui-hint' }, '机制只影响会话页，不影响全局皮肤。'),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-group-title' }, '性能'),
      h('div', { className: 'dcui-row' },
        h('span', null, '省渲染'),
        h(Switch, { checked: value.offscreen === true, onChange: next => update({ offscreen: next }), label: '省渲染' })),
      h('p', { className: 'dcui-hint' }, '离视口超过 2000px 的行跳过渲染。首次滚到未渲染区域可能有一次高度校正。'),

      h('div', { className: 'dcui-sep' }), h(SettingsIO, { value: value, update: update }), h(SettingsPlay, { value: value, update: update }), h(SettingsRecent, { value: value, update: update }), h(SettingsDiag), h(SettingsSnapshot, { value: value, update: update }), h(SettingsCarousel, { value: value, update: update }), h(SettingsShare, { value: value, update: update }), h(SettingsScenes, { value: value, update: update }),

      h('div', { className: 'dcui-sep' }),
      h(SettingsMore, { value: value, update: update }),

      h('div', { className: 'dcui-sep' }),
      h(SettingsAdvanced, { value: value, update: update }),

      h('div', { className: 'dcui-sep' }),
      h('div', { className: 'dcui-row dcui-row-actions' },
        h('button', {
          type: 'button',
          className: 'dcui-chip dcui-chip-wide',
          'data-label': '恢复默认设置',
          'aria-pressed': resetArmed ? 'true' : 'false',
          onClick: () => {
            if (!resetArmed) { setResetArmed(true); return; }
            setResetArmed(false); update(DEFAULTS);
          },
        }, resetArmed ? '再点一次确认重置' : '恢复默认'),
        resetArmed ? h('button', { type: 'button', className: 'dcui-chip', onClick: () => setResetArmed(false) }, '取消') : null),
    ),
  );
}

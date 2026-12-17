// 28-play -- 好玩与成熟机制：随机主题骰子 + 设置方案快照

const PRESET_KEY = 'dsh-cursor-ui:presets';

// 只随机「看得见」的自由组合维度；theme/customCss/fontName/widths 不动。
const RANDOM_DIMS = {
  body: ['sm','normal','lg'], leading: ['tight','normal','loose'],
  code: ['sm','normal','lg'], bubble: ['sm','md','lg'],
  lane: ['narrow','normal','wide'], msg: ['tight','normal','loose'],
  accent: ['normal','violet','green','amber','rose'],
  radius: ['normal','sm','lg','xl'], font: ['sans','normal','serif','mono'],
  shadow: ['none','normal','strong'], density: ['normal','compact','loose'],
  fx: ['normal','rich'], motion: ['on','off'],
  headingGradient: ['off','accent','rainbow'],
};

function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function readPresets() {
  try { const raw = localStorage.getItem(PRESET_KEY); const o = raw ? JSON.parse(raw) : {}; return o && typeof o === 'object' ? o : {}; }
  catch (error) { return {}; }
}
function writePresets(obj) {
  try { localStorage.setItem(PRESET_KEY, JSON.stringify(obj)); } catch (error) { /* 隐私模式 */ }
}

function SettingsPlay({ value, update }) {
  const [name, setName] = useState('');
  const [presets, setPresets] = useState(() => readPresets());
  const [msg, setMsg] = useState('');
  const flash = text => { setMsg(text); setTimeout(() => setMsg(''), 1800); };  const [themeBox, setThemeBox] = useState(null); // null=未开 / 'drawing'=抽取中 / patch=结果
  const drawBox = () => {
    setThemeBox('drawing');
    setTimeout(() => {
      const pack = {};
      const keys = Object.keys(RANDOM_DIMS);
      for (let i = 0; i < 8; i++) { const key = keys[Math.floor(Math.random() * keys.length)]; pack[key] = pickOne(RANDOM_DIMS[key]); }
      setThemeBox(pack);
      update(pack);
      flash('🎁 盲盒开出 ' + Object.keys(pack).length + ' 项');
    }, 900);
  };
  const openBox = () => { if (themeBox && themeBox !== 'drawing') update(themeBox); };
  const refresh = () => setPresets(readPresets());

  const roll = () => {
    const patch = {};
    for (const key of Object.keys(RANDOM_DIMS)) patch[key] = pickOne(RANDOM_DIMS[key]);
    update(patch);
    flash('🎲 已随机 ' + Object.keys(patch).length + ' 项');
  };
  const save = () => {
    const label = name.trim();
    if (!label) { flash('请先填写方案名'); return; }
    const all = readPresets();
    const snap = Object.assign({}, value);
    delete snap.widths;
    all[label] = snap;
    writePresets(all); setName(''); refresh();
    flash('已保存「' + label + '」');
  };
  const load = label => {
    const snap = readPresets()[label];
    if (!snap) { flash('方案不存在'); return; }
    update(snap); flash('已加载「' + label + '」');
  };
  const del = label => {
    const all = readPresets();
    delete all[label]; writePresets(all); refresh();
    flash('已删除「' + label + '」');
  };

  return h('div', null,
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '好玩与方案'),
    h('div', { className: 'dcui-row' }, h('span', null, '随机主题'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: roll }, '🎲 摇一摇')),
    h('div', { className: 'dcui-row' }, h('span', null, '组体滚动渐隐'),
      h(Switch, { checked: value.scrollHint === 'on', onChange: next => update({ scrollHint: next ? 'on' : 'off' }), label: '组体滚动渐隐' })),
    h('div', { className: 'dcui-row' }, h('span', null, '子调用省略提示'),
      h(Switch, { checked: value.subcallHint === 'on', onChange: next => update({ subcallHint: next ? 'on' : 'off' }), label: '子调用省略提示' })),
    h('div', { className: 'dcui-row' }, h('span', null, '贴底跟随指示'),
      h(Switch, { checked: value.followTint === 'on', onChange: next => update({ followTint: next ? 'on' : 'off' }), label: '贴底跟随指示' })),
    h('div', { className: 'dcui-row' }, h('span', null, '可展开提示'),
      h(Switch, { checked: value.expandHint === 'on', onChange: next => update({ expandHint: next ? 'on' : 'off' }), label: '可展开提示' })),
    h('div', { className: 'dcui-row' }, h('span', null, '思考摘要标识'),
      h(Switch, { checked: value.summaryTint === 'on', onChange: next => update({ summaryTint: next ? 'on' : 'off' }), label: '思考摘要标识' })),
    h('div', { className: 'dcui-row' }, h('span', null, 'dock 分隔线'),
      h(Switch, { checked: value.dockSep === 'on', onChange: next => update({ dockSep: next ? 'on' : 'off' }), label: 'dock 分隔线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '插话批次标记'),
      h(Switch, { checked: value.steeringMark === 'on', onChange: next => update({ steeringMark: next ? 'on' : 'off' }), label: '插话批次标记' })),
    h('div', { className: 'dcui-row' }, h('span', null, '组头图标强调'),
      h(Switch, { checked: value.iconAccent === 'on', onChange: next => update({ iconAccent: next ? 'on' : 'off' }), label: '组头图标强调' })),
    h('div', { className: 'dcui-row' }, h('span', null, '过程按钮展开态'),
      h(Switch, { checked: value.processOpen === 'on', onChange: next => update({ processOpen: next ? 'on' : 'off' }), label: '过程按钮展开态' })),
    h('div', { className: 'dcui-row' }, h('span', null, '子调用缩进'),
      h(Switch, { checked: value.subcallsIndent === 'on', onChange: next => update({ subcallsIndent: next ? 'on' : 'off' }), label: '子调用缩进' })),
    h('div', { className: 'dcui-row' }, h('span', null, '子调用行反馈'),
      h(Switch, { checked: value.callRowTint === 'on', onChange: next => update({ callRowTint: next ? 'on' : 'off' }), label: '子调用行反馈' })),
    h('div', { className: 'dcui-row' }, h('span', null, '输入浮层投影'),
      h(Switch, { checked: value.overlayGlow === 'on', onChange: next => update({ overlayGlow: next ? 'on' : 'off' }), label: '输入浮层投影' })),
    h('div', { className: 'dcui-row' }, h('span', null, '非会话面板标记'),
      h(Switch, { checked: value.panelTint === 'on', onChange: next => update({ panelTint: next ? 'on' : 'off' }), label: '非会话面板标记' })),
    h('div', { className: 'dcui-row' }, h('span', null, '侧栏抽屉边线'),
      h(Switch, { checked: value.drawerTint === 'on', onChange: next => update({ drawerTint: next ? 'on' : 'off' }), label: '侧栏抽屉边线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '右栏全屏边线'),
      h(Switch, { checked: value.rightTint === 'on', onChange: next => update({ rightTint: next ? 'on' : 'off' }), label: '右栏全屏边线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '顶栏分隔线'),
      h(Switch, { checked: value.headerLine === 'on', onChange: next => update({ headerLine: next ? 'on' : 'off' }), label: '顶栏分隔线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '拖分栏淡化'),
      h(Switch, { checked: value.dragDim === 'on', onChange: next => update({ dragDim: next ? 'on' : 'off' }), label: '拖分栏淡化' })),
    h('div', { className: 'dcui-row' }, h('span', null, '右栏收起边线'),
      h(Switch, { checked: value.rightCollapse === 'on', onChange: next => update({ rightCollapse: next ? 'on' : 'off' }), label: '右栏收起边线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '全局底栏线'),
      h(Switch, { checked: value.shellBottomLine === 'on', onChange: next => update({ shellBottomLine: next ? 'on' : 'off' }), label: '全局底栏线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '可检视块反馈'),
      h(Switch, { checked: value.inspectScope === 'on', onChange: next => update({ inspectScope: next ? 'on' : 'off' }), label: '可检视块反馈' })),
    h('div', { className: 'dcui-row' }, h('span', null, '前导座边线'),
      h(Switch, { checked: value.leadingLine === 'on', onChange: next => update({ leadingLine: next ? 'on' : 'off' }), label: '前导座边线' })),
    h('div', { className: 'dcui-row' }, h('span', null, '覆盖层压暗'),
      h(Switch, { checked: value.overlayDim === 'on', onChange: next => update({ overlayDim: next ? 'on' : 'off' }), label: '覆盖层压暗' })),
    h('div', { className: 'dcui-row' }, h('span', null, '输入座毛玻璃'),
      h(Switch, { checked: value.seatBlur === 'on', onChange: next => update({ seatBlur: next ? 'on' : 'off' }), label: '输入座毛玻璃' })),
    h('div', { className: 'dcui-row' }, h('span', null, '会话区淡染'),
      h(Switch, { checked: value.regionTint === 'on', onChange: next => update({ regionTint: next ? 'on' : 'off' }), label: '会话区淡染' })),
    h('div', { className: 'dcui-row' }, h('span', null, '标题栏主题色'),
      h(Switch, { checked: value.winbarTint === 'on', onChange: next => update({ winbarTint: next ? 'on' : 'off' }), label: '标题栏主题色' })),
    h('div', { className: 'dcui-row' }, h('span', null, '错误轮次标记'),
      h(Switch, { checked: value.errorTurn === 'on', onChange: next => update({ errorTurn: next ? 'on' : 'off' }), label: '错误轮次标记' })),
    h('div', { className: 'dcui-row' }, h('span', null, '系统流项淡化'),
      h(Switch, { checked: value.sysLineDim === 'on', onChange: next => update({ sysLineDim: next ? 'on' : 'off' }), label: '系统流项淡化' })),
    h('div', { className: 'dcui-row' }, h('span', null, '折叠头反馈'),
      h(Switch, { checked: value.headHover === 'on', onChange: next => update({ headHover: next ? 'on' : 'off' }), label: '折叠头反馈' })),
    h('div', { className: 'dcui-row' }, h('span', null, '动画态淡化'),
      h(Switch, { checked: value.animDim === 'on', onChange: next => update({ animDim: next ? 'on' : 'off' }), label: '动画态淡化' })),
    h('div', { className: 'dcui-row' }, h('span', null, '会话滚动条隐藏'),
      h(Switch, { checked: value.scrollHide === 'on', onChange: next => update({ scrollHide: next ? 'on' : 'off' }), label: '会话滚动条隐藏' })),
    h('div', { className: 'dcui-row' }, h('span', null, '过程组紧凑'),
      h(Switch, { checked: value.groupCompact === 'on', onChange: next => update({ groupCompact: next ? 'on' : 'off' }), label: '过程组紧凑' })),
    h('div', { className: 'dcui-row' }, h('span', null, '节日彩蛋'),
      h(Seg, { value: value.festive, options: [{ value: 'auto', label: '自动' }, { value: 'off', label: '关闭' }], onChange: next => update({ festive: next }) })),
    h('div', { className: 'dcui-row' }, h('span', null, '面板滚动记忆'),
      h(Switch, { checked: value.scrollMemo === 'on', onChange: next => update({ scrollMemo: next ? 'on' : 'off' }), label: '面板滚动记忆' })),
    h('div', { className: 'dcui-row dcui-row-col' }, h('span', null, '方案快照'),
      h('div', { className: 'dcui-preset-save' },
        h('input', { className: 'dcui-preset-input', placeholder: '方案名', 'aria-label': '方案名', value: name,
          onChange: event => setName(event.target.value) }),
        h('button', { type: 'button', className: 'dcui-chip', onClick: save }, '保存'))),
    Object.keys(presets).map(label => h('div', { className: 'dcui-row', key: label },
      h('span', null, label),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => load(label) }, '加载'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => del(label) }, '删'))),
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-row' }, h('span', null, '主题盲盒'),
      h('button', { type: 'button', className: 'dcui-chip ' + (themeBox ? 'dcui-box-open' : ''), onClick: drawBox }, '🎁 抽盲盒')),
    themeBox === 'drawing' ? h('div', { className: 'dcui-box-stage' },
      h('div', { className: 'dcui-box-card dcui-box-shake' }, '🎁'),
      h('p', { className: 'dcui-hint' }, '开启中…')) : null,
    themeBox && themeBox !== 'drawing' ? h('div', { className: 'dcui-box-stage' },
      h('div', { className: 'dcui-box-card dcui-box-reveal' }, '✨'),
      h('p', { className: 'dcui-hint' }, '已应用 ' + Object.keys(themeBox).length + ' 项到当前主题'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: openBox }, '再应用一次')) : null,
    h('div', { className: 'dcui-group-title' }, '成熟机制'),
    h('div', { className: 'dcui-row' }, h('span', null, '面板透明度'),
      h(Seg, { value: value.popGlass, options: [{ value: 'solid', label: '不透明' }, { value: 'glass', label: '毛玻璃' }, { value: 'ghost', label: '半透' }], onChange: next => update({ popGlass: next }) })),
    h('div', { className: 'dcui-row' }, h('span', null, '面板停靠'),
      h(Seg, { value: value.popPos, options: [{ value: 'auto', label: '自动' }, { value: 'left', label: '左' }, { value: 'right', label: '右' }], onChange: next => update({ popPos: next }) })),
    h('div', { className: 'dcui-row' }, h('span', null, '输入光标主题色'),
      h(Seg, {
        value: value.caretTheme,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }],
        onChange: next => update({ caretTheme: next }),
      })),
    h('div', { className: 'dcui-row' }, h('span', null, '折叠行平滑动画'),
      h(Switch, { checked: value.foldSmooth === 'on', onChange: next => update({ foldSmooth: next ? 'on' : 'off' }), label: '折叠行平滑动画' })),
        msg ? h('p', { className: 'dcui-hint' }, msg) : null
  );
}

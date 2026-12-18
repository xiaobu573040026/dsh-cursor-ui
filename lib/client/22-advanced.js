// 22-advanced -- 高级设置：自定义 CSS / 自定义字体名 / 设置导出导入

function SettingsAdvanced({ value, update }) {
  const [copied, setCopied] = useState(false);
  const [armed, setArmed] = useState(false);
  return [
    h('div', { className: 'dcui-group-title' }, '高级'),
    h('div', { className: 'dcui-row dcui-row-col' },
      h('span', null, '自定义 CSS'),
      h(TextArea, {
        label: '自定义 CSS',
        rows: 4,
        value: value.customCss || '',
        placeholder: '[data-chat-flow] p { letter-spacing: 0.02em }',
        onCommit: next => update({ customCss: next }),
      })),
    h('p', { className: 'dcui-hint' }, '最后加载，优先级最高。写多了会影响阅读，字数上限 12000。'),
    h('div', { className: 'dcui-row dcui-row-col' },
      h('span', null, '字体名'),
      h(TextArea, {
        label: '自定义字体名',
        rows: 1,
        value: value.fontName || '',
        placeholder: '例如：Microsoft YaHei（留空 = 用上面「字体」四档）',
        onCommit: next => update({ fontName: next }),
      })),
    h('div', { className: 'dcui-row dcui-row-col' },
      h('span', null, '导出 / 导入'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => {
        try {
          void navigator.clipboard.writeText(JSON.stringify(value));
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch (error) { /* 剪贴板不可用时静默 */ }
      } }, copied ? '已复制 ✓' : '复制设置 JSON'),
      h(TextArea, {
        label: '导入设置 JSON',
        rows: 2,
        value: '',
        placeholder: '粘贴导出的 JSON 后点「应用」',
        onCommit: text => {
          try {
            const parsed = JSON.parse(text);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
            // 只接受 DEFAULTS 里存在且类型一致的键：值域/类型不符的条目丢弃，避免脏值写进 state 后 CSS 属性变空。
            const clean = {};
            for (const key of Object.keys(DEFAULTS)) {
              if (key in parsed && typeof parsed[key] === typeof DEFAULTS[key]) clean[key] = parsed[key];
            }
            update(clean);
          } catch (error) { /* 非法 JSON：忽略 */ }
        },
      })),
    h('div', { className: 'dcui-row dcui-row-col' },
      h('span', null, '恢复默认'),
      h('button', {
        type: 'button',
        className: 'dcui-chip',
        'data-label': '恢复全部默认',
        onClick: () => {
          if (!armed) { setArmed(true); return; }
          setArmed(false);
          update(DEFAULTS);
        },
      }, armed ? '再点一次确认重置' : '恢复全部默认'),
      armed ? h('button', { type: 'button', className: 'dcui-chip', onClick: () => setArmed(false) }, '取消') : null),
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '颜色细节'),
    h('div', { className: 'dcui-row' },
      h('span', null, '内联代码文字'),
      h(Seg, {
        value: value.codeInk,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }, { value: 'muted', label: '淡' }],
        onChange: next => update({ codeInk: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '图片悬停'),
      h(Switch, { checked: value.imgHover === 'on', onChange: next => update({ imgHover: next ? 'on' : 'off' }), label: '图片悬停' })),
    h('div', { className: 'dcui-row' },
      h('span', null, '引用文字色'),
      h(Seg, {
        value: value.quoteInk,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }, { value: 'muted', label: '淡' }],
        onChange: next => update({ quoteInk: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '标题颜色'),
      h(Seg, {
        value: value.headingColor,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }, { value: 'muted', label: '淡' }],
        onChange: next => update({ headingColor: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '表格行悬停'),
      h(Switch, { checked: value.tableHover === 'on', onChange: next => update({ tableHover: next ? 'on' : 'off' }), label: '表格行悬停' })),
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '字重与阴影'),
    h('div', { className: 'dcui-row' },
      h('span', null, '正文字重'),
      h(Seg, {
        value: value.bodyWeight,
        options: [{ value: 'normal', label: '标准' }, { value: 'medium', label: '中' }, { value: 'semibold', label: '半粗' }],
        onChange: next => update({ bodyWeight: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '计时字号'),
      h(Seg, {
        value: value.timerFs,
        options: [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }],
        onChange: next => update({ timerFs: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '气泡外发光'),
      h(Switch, { checked: value.bubbleGlow === 'on', onChange: next => update({ bubbleGlow: next ? 'on' : 'off' }), label: '气泡外发光' })),
    h('div', { className: 'dcui-row' },
      h('span', null, '图片描边'),
      h(Switch, { checked: value.imgBorder === 'on', onChange: next => update({ imgBorder: next ? 'on' : 'off' }), label: '图片描边' })),
    h('div', { className: 'dcui-row' },
      h('span', null, '代码块阴影'),
      h(Switch, { checked: value.codeShadow === 'on', onChange: next => update({ codeShadow: next ? 'on' : 'off' }), label: '代码块阴影' })),
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '细节补充'),
    h('div', { className: 'dcui-row' },
      h('span', null, '列表标记颜色'),
      h(Seg, {
        value: value.listBullet,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }, { value: 'muted', label: '淡' }],
        onChange: next => update({ listBullet: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '分隔线宽度'),
      h(Seg, {
        value: value.hrWidth,
        options: [{ value: 'short', label: '短' }, { value: 'normal', label: '标准' }, { value: 'full', label: '满宽' }],
        onChange: next => update({ hrWidth: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '图片宽度'),
      h(Seg, {
        value: value.imgWidth,
        options: [{ value: '60', label: '60%' }, { value: '80', label: '80%' }, { value: 'normal', label: '100%' }],
        onChange: next => update({ imgWidth: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '引用边框宽'),
      h(Seg, {
        value: value.quoteBorder,
        options: [{ value: 'thin', label: '细 2px' }, { value: 'normal', label: '标准' }, { value: 'thick', label: '粗 5px' }],
        onChange: next => update({ quoteBorder: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '链接下划线'),
      h(Seg, {
        value: value.linkUnderline,
        options: [{ value: 'thin', label: '细' }, { value: 'normal', label: '标准' }, { value: 'thick', label: '粗' }],
        onChange: next => update({ linkUnderline: next }),
      })),
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '排版补充'),
    h('div', { className: 'dcui-row' },
      h('span', null, '分隔线颜色'),
      h(Seg, {
        value: value.hrColor,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }, { value: 'muted', label: '淡' }],
        onChange: next => update({ hrColor: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '图片阴影'),
      h(Switch, { checked: value.imgShadow === 'on', onChange: next => update({ imgShadow: next ? 'on' : 'off' }), label: '图片阴影' })),
    h('div', { className: 'dcui-row' },
      h('span', null, '单元格对齐'),
      h(Seg, {
        value: value.cellValign,
        options: [{ value: 'normal', label: '标准' }, { value: 'top', label: '顶' }, { value: 'middle', label: '居中' }],
        onChange: next => update({ cellValign: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '段落首行缩进'),
      h(Switch, { checked: value.paraIndent === 'on', onChange: next => update({ paraIndent: next ? 'on' : 'off' }), label: '段落首行缩进' })),
    h('div', { className: 'dcui-row' },
      h('span', null, '有序列表编号'),
      h(Seg, {
        value: value.olStyle,
        options: [{ value: 'normal', label: '标准' }, { value: 'roman', label: '罗马' }, { value: 'alpha', label: '字母' }],
        onChange: next => update({ olStyle: next }),
      })),
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '排版补充 2'),
    h('div', { className: 'dcui-row' },
      h('span', null, '图片对齐'),
      h(Seg, {
        value: value.imgAlign,
        options: [{ value: 'normal', label: '标准' }, { value: 'center', label: '居中' }],
        onChange: next => update({ imgAlign: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '引用块内边距'),
      h(Seg, {
        value: value.quotePad,
        options: [{ value: 'compact', label: '紧凑' }, { value: 'normal', label: '标准' }, { value: 'roomy', label: '宽松' }],
        onChange: next => update({ quotePad: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '表格边框颜色'),
      h(Seg, {
        value: value.tableBorder,
        options: [{ value: 'normal', label: '标准' }, { value: 'accent', label: '强调色' }, { value: 'muted', label: '淡' }],
        onChange: next => update({ tableBorder: next }),
      })),
    h('div', { className: 'dcui-row' },
      h('span', null, '标题大写'),
      h(Switch, { checked: value.headingUpper === 'on', onChange: next => update({ headingUpper: next ? 'on' : 'off' }), label: '标题大写' })),
    h('div', { className: 'dcui-row' },
      h('span', null, '段落对齐'),
      h(Seg, {
        value: value.paraAlign,
        options: [{ value: 'normal', label: '标准' }, { value: 'justify', label: '两端对齐' }],
        onChange: next => update({ paraAlign: next }),
      })),
    h('div', { className: 'dcui-group-title' }, '卡片层次'),
    h('p', { className: 'dcui-hint' }, '卡片外框与内框之间的留白、内层底色对比；内层留白随内间距自动伸缩。'),
    h('div', { className: 'dcui-row' }, h('span', null, '层次一键方案'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => update({ cardGap: 'normal', cardTint: 'normal', cardRadius: 'normal', cardStroke: 'normal' }) }, '标准'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => update({ cardGap: 'tight', cardTint: 'soft', cardRadius: 'normal', cardStroke: 'soft' }) }, '清爽'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => update({ cardGap: 'loose', cardTint: 'strong', cardRadius: 'lg', cardStroke: 'strong' }) }, '浓郁')),
    h('div', { className: 'dcui-row' }, h('span', null, '卡片内间距'),
      h(Seg, {
        value: value.cardGap,
        options: [{ value: 'tight', label: '紧凑' }, { value: 'normal', label: '标准' }, { value: 'loose', label: '宽松' }],
        onChange: next => update({ cardGap: next }),
      })),
    h('div', { className: 'dcui-row' }, h('span', null, '卡片层次对比'),
      h(Seg, {
        value: value.cardTint,
        options: [{ value: 'soft', label: '柔和' }, { value: 'normal', label: '标准' }, { value: 'strong', label: '强' }],
        onChange: next => update({ cardTint: next }),
      })),
    h('div', { className: 'dcui-row' }, h('span', null, '卡片圆角缩放'),
      h(Seg, {
        value: value.cardRadius,
        options: [{ value: 'sm', label: '小' }, { value: 'normal', label: '标准' }, { value: 'lg', label: '大' }],
        onChange: next => update({ cardRadius: next }),
      })),
    h('div', { className: 'dcui-row' }, h('span', null, '卡片描边强度'), h(Seg, { value: value.cardStroke, options: [{ value: 'soft', label: '柔和' }, { value: 'normal', label: '标准' }, { value: 'strong', label: '强' }], onChange: next => update({ cardStroke: next }) })),
  ];
}

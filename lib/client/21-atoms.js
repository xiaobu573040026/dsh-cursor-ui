// 21-atoms -- Switch and Segmented control

function Switch({ checked, onChange, label }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        className: 'dcui-switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        onClick: () => onChange(!checked),
      }, h('i', null));
    }

    /**
     * 原生 select。模板有 5 个选项，用 Seg 会撑爆面板宽度；
     * select 在窄容器里更稳，也自带键盘可达性。
     */
    function Select({ value, options, onChange, label }) {
      return h('select', {
        className: 'dcui-select',
        'aria-label': label,
        value,
        onChange: event => onChange(event.target.value),
      }, options.map(option => h('option', { key: option.value, value: option.value }, option.label)));
    }

    function Seg({ value, options, onChange }) {
      return h('div', { className: 'dcui-seg', role: 'group' }, options.map(option =>
        h('button', {
          key: option.value,
          type: 'button',
          'aria-pressed': value === option.value ? 'true' : 'false',
          onClick: () => onChange(option.value),
        },
        // 7.76.0 色点：option.color 存在时按钮前挂小色块（强调色所见即所得）。
        option.color ? h('i', { className: 'dcui-swatch', style: { background: option.color } }) : null,
        option.label)));
    }

    /** 状态汇总：红=出错 黄=等待 绿=完成 蓝=进行中，一套语言到底。 */

    /** 多行输入 + 提交按钮（5.14.0 自定义 CSS）。只在点「应用」时提交，避免每敲一个字都写盘。 */
    function TextArea({ value, placeholder, rows, onCommit, label }) {
      const [text, setText] = useState(value == null ? '' : String(value));
      useEffect(() => { setText(value == null ? '' : String(value)); }, [value]);
      return h('div', { className: 'dcui-textarea-wrap' },
        h('textarea', {
          className: 'dcui-textarea',
          'aria-label': label,
          rows: rows || 4,
          spellCheck: false,
          value: text,
          placeholder: placeholder,
          onChange: event => setText(event.target.value),
        }),
        h('button', { type: 'button', className: 'dcui-chip dcui-chip-wide', onClick: () => onCommit(text) }, '应用'));
    }

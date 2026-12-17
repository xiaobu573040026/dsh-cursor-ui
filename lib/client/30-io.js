// 30-io -- 方案文件导入/导出（Blob 下载 + FileReader），成熟完整的数据可携带机制

function SettingsIO({ value, update }) {
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const flash = (text, hold) => { setMsg(text); setTimeout(() => setMsg(''), hold || 2000); };

  const exportFile = () => {
    const snap = Object.assign({}, value); delete snap.widths;
    const payload = JSON.stringify({ app: 'dsh-cursor-ui', version: VERSION, settings: snap }, null, 2);
    let url = null;
    try {
      url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = 'dsh-cursor-ui-' + Date.now() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      flash('✓ 已导出方案文件');
    } catch (error) { flash('导出失败：' + (error && error.message)); }
    finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
  };

  const importFile = event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) { flash('文件过大（>1MB），请检查内容'); if (fileRef.current) fileRef.current.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result));
        // 7.75.0 schema 校验：带 app 字段但非本插件 → 明确报错（防误导入其他 JSON 部分命中）
        if (obj && obj.app && obj.app !== 'dsh-cursor-ui') throw new Error('这是「' + obj.app + '」的文件，不是本插件方案');
        const src = obj && obj.settings ? obj.settings : obj;
        if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('格式不对');
        // 7.72.0 导入明细：未知键/类型不符不再静默丢弃，逐条列出（最多 3 个）。
        const clean = {};
        const ignored = [];
        for (const key of Object.keys(src)) {
          if (!(key in DEFAULTS)) { ignored.push(key); continue; }
          if (typeof src[key] !== typeof DEFAULTS[key]) { ignored.push(key + '(类型)'); continue; }
          clean[key] = src[key];
        }
        if (!Object.keys(clean).length) throw new Error('无有效设置');
        update(clean);
        const from = obj && obj.version ? '（来自 ' + obj.version + '）' : '';
        if (ignored.length) {
          const more = ignored.length > 3 ? ' 等' + ignored.length + '项' : '';
          flash('✓ 导入 ' + Object.keys(clean).length + ' 项' + from + ' · 忽略 ' + ignored.length + ' 项：' + ignored.slice(0, 3).join('、') + more, 4000);
        } else {
          flash('✓ 已导入 ' + Object.keys(clean).length + ' 项设置' + from);
        }
      } catch (error) { flash('导入失败：' + (error && error.message)); }
      if (fileRef.current) fileRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return h('div', null,
    h('div', { className: 'dcui-group-title' }, '方案文件'),
    h('div', { className: 'dcui-row' }, h('span', null, '导出 / 导入'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: exportFile }, '导出文件'),
      h('button', { type: 'button', className: 'dcui-chip', onClick: () => fileRef.current && fileRef.current.click() }, '导入文件')),
    h('input', { ref: fileRef, type: 'file', accept: '.json,application/json', style: { display: 'none' }, 'aria-label': '选择方案文件', onChange: importFile }),
    msg ? h('p', { className: 'dcui-hint' }, msg) : null
  );
}

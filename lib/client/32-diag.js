// 32-diag -- 诊断面板：读取 skin-watch 真实运行状态，让用户自查插件是否健康

function SettingsDiag() {
  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 2000); return () => clearInterval(id); }, []);
  const st = (typeof window !== 'undefined' && window.__dcuiWatchState) || null;
  const rows = st ? [
    ['监听启动', st.started ? '✓' : '✗'],
    ['心跳数', String(st.ticks)],
    ['版本核对成功', String(st.revOk)],
    ['版本核对失败', String(st.revFail)],
    ['样式已应用', String(st.applied)],
    ['样式存在', st.styleFound ? '✓' : '✗'],
    ['样式在 HEAD', st.styleInHead ? '✓' : String(st.styleInHead)],
    ['CSS 规则数', String(st.sheetRules)],
  ] : [['状态', '监听尚未启动']];
  const healthy = st && st.started && st.ticks > 0 && st.styleFound;
  return h('div', null,
    h('div', { className: 'dcui-sep' }),
    h('div', { className: 'dcui-group-title' }, '运行状态 ' + (healthy ? '✓ 正常' : '· 检查中')),
    rows.map(([k, v]) => h('div', { className: 'dcui-row', key: k },
      h('span', null, k), h('code', null, v))),
    h('p', { className: 'dcui-hint' }, '每 2 秒刷新；数据来自皮肤监听的真实自检状态。')
  );
}

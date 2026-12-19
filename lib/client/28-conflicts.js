// 28-conflicts -- 设置面板的组合冲突提示：一个设置压过另一个时给出可见提示
// 9.9.13：hideClock=on 会让 timer/clockFs/clockFmt 等失效；把「谁压过谁」显式告诉用户，避免当成 bug。
function settingsConflicts(v) {
  const list = [];
  if (v.hideClock === 'on' && (v.timer !== 'normal' || v.clockFs !== 'normal' || v.clockFmt !== 'en' || v.clockLabel !== 'normal' || v.timerFs !== 'normal'))
    list.push('隐藏计时已开：计时样式 / 字号 / 格式 / 标签不生效');
  if (v.hideStatus === 'on' && (v.status !== 'normal' || v.statusPos !== 'auto' || v.statusPulse !== 'off'))
    list.push('隐藏状态条已开：状态样式 / 位置 / 脉冲不生效');
  if (v.hideThink === 'on' && (v.thinkAuto !== 'on' || v.thinkAutoFold !== 'on' || v.summaryTint !== 'off'))
    list.push('隐藏思考块已开：思考自动展开 / 折叠 / 摘要染色不生效');
  if (v.hideTool === 'on' && v.toolTint !== 'off')
    list.push('隐藏工具块已开：工具块染色不生效');
  if (v.codeHeader === 'hide' && v.codeLang === 'on')
    list.push('代码头部已隐藏：语言标签（codeLang）不生效');
  if (v.bubbleStyle === 'outlined' && v.userBg !== 'normal')
    list.push('气泡描边 + 用户底色：底色覆盖 outlined 的透明底（描边保留）');
  return list;
}

function SettingsConflicts({ value }) {
  const list = settingsConflicts(value || {});
  if (!list.length) return null;
  return h('div', { className: 'dcui-conflicts' },
    ...list.map((text, i) => h('p', { key: i, className: 'dcui-hint' }, '⚠ ' + text)));
}

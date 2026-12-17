// 46-festive -- 节日彩蛋：公历节日表驱动，顶栏前导座挂 emoji（纯 ::after attr，零布局影响）
// 独立机制：节日值不进 DEFAULTS 存储链（用户开关 festive 才进）；同 themeByTime 模式
// 每小时复查，跨午夜自动切节日 / 出窗口自动摘除。7.74.0 扩展为节日表 + data-dcui-festive-emoji
// 通用投影 —— CSS 一条规则吃所有节日，加节日不再加规则。

const FESTIVE_KEY = 'dsh-cursor-ui:festive';

/** 公历节日表：[id, emoji, 起月, 起日, 止月, 止日]（月 0 基；起月>止月 = 跨自然年回绕）。 */
const FESTIVALS = [
  ['newyear', '🎆', 11, 30, 0, 2],   // 跨年
  ['valentine', '🌹', 1, 14, 1, 14],
  ['women', '🌷', 2, 8, 2, 8],
  ['children', '🎈', 5, 1, 5, 1],
  ['national', '🇨🇳', 9, 1, 9, 7],   // 10-01~07（月 0 基）
  ['halloween', '🎃', 9, 28, 9, 31],
  ['xmas', '🎄', 11, 20, 11, 26],
];

/** 命中判定：返回 [id, emoji] 或 null。回绕段（起月>止月）拆两段比较。 */
function festiveOfDate(now) {
  const m = now.getMonth();
  const d = now.getDate();
  for (const [id, emoji, sm, sd, em, ed] of FESTIVALS) {
    if (sm <= em) {
      if (m === sm && m === em) { if (d >= sd && d <= ed) return [id, emoji]; continue; }
      if ((m === sm && d >= sd) || (m > sm && m < em) || (m === em && d <= ed)) return [id, emoji];
    } else if ((m === sm && d >= sd) || (m === em && d <= ed)) return [id, emoji];
  }
  return null;
}

function applyFestive() {
  if (typeof document === 'undefined') return;
  const toggle = document.documentElement.getAttribute('data-dcui-festive-toggle');
  const hit = toggle === 'off' ? null : festiveOfDate(new Date());
  document.documentElement.setAttribute('data-dcui-festive', hit ? hit[0] : 'none');
  document.documentElement.setAttribute('data-dcui-festive-emoji', hit ? hit[1] : '');
  try {
    const today = new Date().toISOString().slice(0, 10);
    localStorage.setItem(FESTIVE_KEY, JSON.stringify({ date: today, value: hit ? hit[0] : 'none', emoji: hit ? hit[1] : '' }));
  } catch (error) { /* 隐私模式：属性已生效，记录失败不影响 */ }
}

function startFestive() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__dcuiFestiveStarted) return;
  window.__dcuiFestiveStarted = true;
  applyFestive();
  // 每小时复查：跨午夜自动切节日 / 出窗口自动摘装饰。
  window.setInterval(applyFestive, 3600000);
}

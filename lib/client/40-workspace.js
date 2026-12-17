// 40-workspace -- Tab 工作区：主标签「小布样式方案」+ 分类标签页 + 预设方案
// 设计：不搬动已有控件代码，给每个 .dcui-group-title 分类，Tab 切换时按类显示/隐藏组。

const WS_PRESET_KEY = 'dsh-cursor-ui:workspace-presets';
const WS_TABS_KEY = 'dsh-cursor-ui:workspace-tabs';
const MAX_TABS = 8; // 主标签之外最多 8 个分类标签，防止占用过多空间

// 5 套预设风格：每套是「整体风格下的完整自定义组合」。
// patch 只写与 DEFAULTS 不同的键；未来新增的键缺失即取默认 —— 预设自动跟进新设计。
const BUI_PRESETS = {
  balance: { name: '小布·均衡', desc: '舒适增强 · 推荐', patch: {
    bubble: 'lg', leading: 'loose', radius: 'lg', shadow: 'normal', fx: 'rich',
    accent: 'violet', codeStyle: 'filled', bubbleStyle: 'filled', contrast: 'crisp',
    scrollbar: 'thin', focus: 'accent', headingGradient: 'off', tableTabular: 'on', markStyle: 'accent', bubbleInset: 'on',
  } },
  mist: { name: '晨雾·清雅', desc: '浅色留白 · 柔和衬线', patch: {
    font: 'serif', bg: 'paper', ink: 'soft', leading: 'loose',
    body: 'lg', bubble: 'md', radius: 'lg', shadow: 'none', fx: 'normal',
    accent: 'normal', quote: 'plain', hrSoft: 'on', quoteBg: 'on', imageFilter: 'sepia',
  } },
  ink: { name: '墨夜·沉浸', desc: '紧凑低干扰 · 专注', patch: {
    density: 'compact', lane: 'narrow', msg: 'tight', hideClock: 'on', hideStatus: 'on',
    shadow: 'none', fx: 'normal', motion: 'off', scrollbar: 'thin',
    headingWeight: 'normal', codeShine: 'off', auroraBg: 'off', selBg: 'on', codeGlow: 'off',
  } },
  candy: { name: '糖果·活泼', desc: '彩虹渐变 · 动效丰富', patch: {
    accent: 'rose', headingGradient: 'rainbow', auroraBg: 'on', bubbleFloat: 'on',
    codeShine: 'on', statusPulse: 'on', imgFrame: 'on', fx: 'rich', motion: 'on',
    radius: 'xl', bubble: 'lg', linkArrow: 'on', scrollGlow: 'on', markGlow: 'on', bubbleTilt: 'on',
  } },
  zen: { name: '禅意·极简', desc: '隐藏装饰 · 纯净阅读', patch: {
    hideClock: 'on', hideStatus: 'on', hideThink: 'on', hideTool: 'on',
    fx: 'normal', motion: 'off', shadow: 'none', bg: 'normal', accent: 'normal',
    codeStyle: 'flat', bubbleStyle: 'normal', radius: 'sm', hrSoft: 'on', imageFilter: 'gray', focusRing: 'on',
  } },
};

// 分类标签页：group 标题关键字 -> 分类 id。未命中的归入「其他」。
const TAB_CATEGORIES = {
  style: { name: '样式方案', match: ['样式方案','全局皮肤','字体与配色','细节与美化','模板','颜色细节','字重与阴影','细节补充','文字微调','元素微调','高级','小布样式方案'] },
  layout: { name: '排版布局', match: ['会话样式','排版细节','排版补充','段落','标题'] },
  fun: { name: '趣味玩法', match: ['好玩','盲盒','骰子','轮播','情景','标题渐变'] },
  tools: { name: '工具机制', match: ['会话机制','性能','方案','最近使用','运行状态','快照','分享','导入','导出','搜索','快捷键','诊断','成熟机制','主题分享'] },
};
const DEFAULT_TABS = ['style','layout','fun','tools']; // 4 个分类标签默认全部显示（用户要求可直接切换）

function wsRead(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
  catch (error) { return fallback; }
}
function wsWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* 隐私模式 */ }
}
function applyPreset(patch, value, update) {
  // 只接受 DEFAULTS 中存在的键（自动丢弃已移除的旧键），未列出的键回默认。
  const next = {};
  for (const key of Object.keys(DEFAULTS)) next[key] = Object.prototype.hasOwnProperty.call(patch, key) ? patch[key] : DEFAULTS[key];
  update(next);
}

/**
 * 主题门禁：四套模板必须真的"换皮"，而不是只换一个点缀色。
 *
 * 判据来自实际失败：第一版只覆盖 12 个变量，用户反馈"四个模板切换感觉差不多"。
 * 根因是宿主所有 alias（背景/文字/边框/markdown）都从 --dsw-static-* 派生，
 * 只改 accent 等于只换了链接色，surface/text/border 全是原样。
 *
 * 样式层已拆成 global/（色板 + alias 覆盖）与 conversation/（形状/排版 + 数值档位），
 * 本门禁分别读取两个生成文件：颜色断言看 global，形状断言看 conversation。
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const CSS_DIR = join(PKG, 'assets', 'css');
const globalCss = readFileSync(join(CSS_DIR, 'global', '05-theme-global.css'), 'utf8');
const conversationCss = readFileSync(join(CSS_DIR, 'conversation', '05-theme-conversation.css'), 'utf8');
const compose = readFileSync(join(CSS_DIR, 'conversation', '90-compose.css'), 'utf8');
const allCss = globalCss + '\n' + conversationCss + '\n' + compose;
const tokens = readFileSync(join(CSS_DIR, '00-tokens.css'), 'utf8');
const client = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

const THEMES = ['cursor', 'codex', 'claude', 'gemini'];

// 逐行扫描比正则抠块稳：找每个 theme 的起始行，直到遇到行首的 "}"
function blockOf(source, theme) {
  const lines = source.split(/\r?\n/);
  const start = lines.findIndex(l => l.includes('data-dcui-theme="' + theme + '"'));
  if (start < 0) return '';
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].trim() === '}') break;
    out.push(lines[i]);
  }
  return out.join('\n');
}
const blocks = {};
const shapeBlocks = {};
for (const t of THEMES) {
  blocks[t] = blockOf(globalCss, t);
  shapeBlocks[t] = blockOf(conversationCss, t);
}

// 1. 完整 static 色板
for (const theme of THEMES) {
  check(theme + ' 模板块存在', blocks[theme].length > 0);
  const rampCount = (blocks[theme].match(/--dsw-static-(?:neutral(?:-bluish)?|blue|deepseek)-[a-z0-9]+\s*:/g) || []).length;
  check(theme + ' 覆盖完整 static 色板（≥60 个）', rampCount >= 60, 'got ' + rampCount);
}

// 2. 强调色互不相同
const valueOf = (block, prop) => {
  const m = block.match(new RegExp(prop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*([^;]+);'));
  return m ? m[1].trim() : '';
};
const accents = THEMES.map(t => valueOf(blocks[t], '--dcui-accent'));
check('四套强调色互不相同', new Set(accents).size === 4, accents.join(' | '));

// 3. 中性色板真的不同
const rgbOf = s => {
  const m = s.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const KEY = 'neutral-500';
const ramps = THEMES.map(t => rgbOf(valueOf(blocks[t], '--dsw-static-' + KEY)));
check('中性色板四套互不相同', new Set(ramps.map(r => r && r.join(','))).size === 4,
  ramps.map(r => r ? 'rgb(' + r.join(',') + ')' : '?').join(' | '));

// 4. 色温
const tempOf = rgb => {
  if (!rgb) return '?';
  const [r, , b] = rgb;
  if (r > b + 3) return 'warm';
  if (b > r + 3) return 'cool';
  return 'neutral';
};
check('Claude 中性色偏暖', tempOf(rgbOf(valueOf(blocks.claude, '--dsw-static-' + KEY))) === 'warm',
  tempOf(rgbOf(valueOf(blocks.claude, '--dsw-static-' + KEY))));
check('Gemini 中性色偏冷', tempOf(rgbOf(valueOf(blocks.gemini, '--dsw-static-' + KEY))) === 'cool',
  tempOf(rgbOf(valueOf(blocks.gemini, '--dsw-static-' + KEY))));
check('Cursor 中性色不偏色', tempOf(rgbOf(valueOf(blocks.cursor, '--dsw-static-' + KEY))) === 'neutral',
  tempOf(rgbOf(valueOf(blocks.cursor, '--dsw-static-' + KEY))));

// 5. 形状/排版差异（conversation 生成文件）
check('四套圆角至少 3 种', new Set(THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-radius-panel'))).size >= 3,
  THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-radius-panel')).join(' | '));
check('四套正文号至少 2 种', new Set(THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-body-fs'))).size >= 2,
  THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-body-fs')).join(' | '));
check('四套行高至少 3 种', new Set(THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-leading-normal'))).size >= 3,
  THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-leading-normal')).join(' | '));
check('四套列宽至少 3 种', new Set(THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-lane-max'))).size >= 3,
  THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-lane-max')).join(' | '));
check('四套消息间距至少 3 种', new Set(THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-msg-gap'))).size >= 3,
  THEMES.map(t => valueOf(shapeBlocks[t], '--dcui-msg-gap')).join(' | '));

// 5.5 分层边界：颜色只进 global，形状只进 conversation
check('生成文件分层：颜色在 global、形状在 conversation',
  !globalCss.includes('--dcui-radius-panel') && !conversationCss.includes('--dsw-static-') && conversationCss.includes('--dcui-radius-panel'));
check('alias 表面/文字/边框覆盖并入 global 生成文件',
  globalCss.includes('--dsw-alias-bg-base: var(--dsw-static-neutral-50)') &&
  globalCss.includes('--dcui-fg: var(--dsw-static-neutral-800') &&
  /prefers-color-scheme:\s*dark/.test(globalCss));

// 5.6 引用完整性：global 里引用的 --dsw-static-* 必须在生成文件里有定义。
// 真实踩过的坑：宿主色阶叫 neutral-00（两个 0），alias 块写成 neutral-0 →
// --dsw-alias-bg-layer-2/3 变成 invalid at computed-value time，
// 凡是用 layer-2/3 作背景的宿主组件全部透明（用户反馈「设置里直接透视」）。
const staticRefs = [...globalCss.matchAll(/var\((--dsw-static-[a-z0-9-]+)/g)].map(m => m[1]);
const staticDefs = new Set([...globalCss.matchAll(/(--dsw-static-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
const staticMissing = [...new Set(staticRefs)].filter(r => !staticDefs.has(r));
check('global 引用的 static token 都有定义（neutral-00 不是 neutral-0）', staticMissing.length === 0, staticMissing.join(', '));

// 6. 自由组合维度（六个数值档位在 conversation 05，五个开关/材质档位在 conversation 90）
const VALUE_DIMS = ['body', 'leading', 'code', 'bubble', 'lane', 'msg'];
const MATERIAL_DIMS = ['code-style', 'bubble-style', 'font', 'shadow', 'motion'];
for (const dim of VALUE_DIMS) {
  check('数值维度 ' + dim + ' 有档位规则', new RegExp('html\\[data-dcui-' + dim + '="').test(conversationCss));
}
for (const dim of MATERIAL_DIMS) {
  check('材质维度 ' + dim + ' 有档位规则', new RegExp('html\\[data-dcui-' + dim + '="').test(compose));
}
check('自由组合不写 normal 档',
  !/data-dcui-(body|leading|code|bubble|lane|msg|code-style|bubble-style|font|shadow)="normal"/.test(allCss));

// 7. 生成一致性（--check 同时校验两个生成文件）
let genOk = true;
try { execFileSync(process.execPath, [join(PKG, 'build', 'gen-themes.mjs'), '--check'], { stdio: 'pipe' }); }
catch { genOk = false; }
check('global/05-theme-global.css 与 conversation/05-theme-conversation.css 与生成器一致', genOk, 'run: node build/gen-themes.mjs');

// 8. client 契约
check('默认档用 removeAttribute', /removeAttribute\('data-dcui-theme'\)/.test(client));
check('非默认档才 setAttribute', /value\.theme !== 'default'[\s\S]{0,80}setAttribute\('data-dcui-theme'/.test(client));
check('00-tokens 不重复定义档位', !/html\[data-dcui-(body|leading|code|bubble|lane|msg)=/.test(tokens));

// 9. 会话签名装饰（80-theme-decor）与宿主内容钩子（85-host-content）
const decorCss = readFileSync(join(CSS_DIR, 'conversation', '80-theme-decor.css'), 'utf8');
const hostCss = readFileSync(join(CSS_DIR, 'conversation', '85-host-content.css'), 'utf8');
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const ruleBlocks = s => [...stripComments(s).matchAll(/([^{}@]+?)\s*\{([^{}]*)\}/g)]
  .map(m => ({ sel: m[1].trim(), body: m[2] }));
const decorRules = ruleBlocks(decorCss);
const decorByTheme = {};
for (const t of THEMES) {
  decorByTheme[t] = decorRules.filter(r => r.sel.includes('html[data-dcui-theme="' + t + '"]'));
  check(t + ' 模板 >= 3 条会话签名规则', decorByTheme[t].length >= 3, String(decorByTheme[t].length));
}
check('80-theme-decor 每条规则都挂在模板属性下',
  decorRules.every(r => /html\[data-dcui-theme="(cursor|codex|claude|gemini)"\]/.test(r.sel)));
check('80-theme-decor 一条规则只属于一个模板',
  decorRules.every(r => THEMES.filter(t => r.sel.includes('data-dcui-theme="' + t + '"')).length === 1));
check('80-theme-decor 不用 _title/_leading/_chevron 这类后缀类名',
  !/\[class\*="_?(title|leading|chevron|activityIcon)"/.test(decorCss));
check('85-host-content 不用 [class*=] 后缀类名选择器', !/\[class\*?=/.test(stripComments(hostCss)));
check('85-host-content 改用 data-* 稳定钩子',
  ['[data-variant="think"]', '[data-chat-flow-kind="tool-call"]', '[data-disclosure-row]',
    '[data-code-block-banner]', '[data-chat-history]'].every(s => hostCss.includes(s)));
check('85-host-content 不写裸 hex（颜色全走 token）', !/#[0-9a-fA-F]{3,8}\b/.test(stripComments(hostCss)));
const themeHas = (t, re) => decorByTheme[t].some(r => re.test(r.sel + ' ' + r.body));
check('Cursor 签名：气泡左缘强调线 + banner 强调条 + 计时等宽 + 快过渡',
  themeHas('cursor', /border-left:\s*2px solid var\(--dcui-accent\)/) &&
  themeHas('cursor', /\[data-code-block-banner\]/) &&
  themeHas('cursor', /_durationNumber/) && themeHas('cursor', /tabular-nums/) &&
  themeHas('cursor', /transition:\s*color var\(--dcui-dur-fast\)/));
check('Codex 签名：› 提示符 + 工具行 • + 等宽 + 直角代码块',
  themeHas('codex', /content:\s*"›"/) && themeHas('codex', /content:\s*"•"/) &&
  themeHas('codex', /monospace/) && themeHas('codex', /--dcui-code-radius/));
check('Claude 签名：思考斜体 + 衬线标题 + 短横列表',
  themeHas('claude', /font-style:\s*italic/) && themeHas('claude', /serif/) &&
  themeHas('claude', /::marker/));
check('Gemini 签名：渐变标题 + 气泡尖角 + 代码块渐变线 + 光晕',
  themeHas('gemini', /background-clip:\s*text/) && themeHas('gemini', /--dcui-bubble-tail/) &&
  themeHas('gemini', /\.md-code-block::before/) && themeHas('gemini', /radial-gradient/));


// 10. 「预设自定义」= 完整继承 v4 的会话样式
const presetV4 = readFileSync(join(CSS_DIR, 'conversation', '96-preset-v4.css'), 'utf8');
check('预设自定义文件存在且只作用于无 theme 的默认态',
  /html:not\(\[data-dcui-theme\]\)/.test(presetV4) &&
  presetV4.includes('--dcui-composer-radius: 26px') &&
  presetV4.includes('--dcui-bubble-radius: 20px') &&
  presetV4.includes('--dcui-card-radius: 10px'));
// 6.0.0 回归：这条 body 规则必须保持 :where() 降特异度，否则它会盖回 6 个档位变量（改设置没反应）
check('预设自定义基线用 :where 降特异度（不盖住数值档位）',
  /:where\(html:not\(\[data-dcui-theme\]\)\) body\s*\{/.test(presetV4));
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const mechNeedles = {
  '85-host-content.css': 'html[data-dcui-theme] [data-chat-flow]',
  '91-composer.css': 'html[data-dcui-theme] [data-composer-card] {',
  '92-status.css': 'html[data-dcui-theme] [data-chat-running]:not([data-holding]) {',
  '93-timer.css': 'html[data-dcui-theme] .dcui-block-clock {',
  '94-motion.css': 'html[data-dcui-theme][data-dcui-busy="1"]',
};
const mechMissing = Object.entries(mechNeedles)
  .filter(([f, needle]) => !stripC(readFileSync(join(CSS_DIR, 'conversation', f), 'utf8')).includes(needle))
  .map(([f]) => f);
check('5.x 会话机制层的基础规则全部限定在模板下（预设自定义回到 v4）', mechMissing.length === 0, mechMissing.join(','));
const convAll = ['60-content.css', '80-theme-decor.css', '85-host-content.css', '90-compose.css', '91-composer.css', '92-status.css', '93-timer.css', '94-motion.css', '96-preset-v4.css']
  .map(f => readFileSync(join(CSS_DIR, 'conversation', f), 'utf8')).join('\n');
check('显式档位（composer/status/timer/fx）不受模板限定',
  ['html[data-dcui-composer="outline"] [data-composer-card]', 'html[data-dcui-status="dot"]', 'html[data-dcui-timer="pill"] .dcui-block-clock', 'html[data-dcui-fx="rich"]'].every(s => convAll.includes(s)));


// 11. 预设自定义恢复 v4 的蓝色系统与输出内容框（继承层，限定 html:not([data-dcui-theme])）
const baseCss = readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
check('继承层含 v4 蓝色系统（思考/工具/代码 banner 蓝 #2447A6 + 发送键 #288AFC），且只在预设自定义生效',
  baseCss.includes('html:not([data-dcui-theme]) [data-disclosure-header]') &&
  baseCss.includes('html:not([data-dcui-theme]) [data-code-block-banner]') &&
  baseCss.includes('#2447A6') && baseCss.includes('#288AFC') &&
  /html:not\(\[data-dcui-theme\]\)[^{]*\[data-chat-flow-kind="tool-call"\] \[class\*="callRow"\]/.test(baseCss));
check('继承层含 v4 输出内容框（代码块 #F6F6F6 / 引用块 #F8FAFC / 表格边框）',
  baseCss.includes('background:#F6F6F6 !important') &&
  baseCss.includes('background:#F8FAFC !important') &&
  baseCss.includes('#E2E7EE'));

check('预设自定义恢复 v4 的输出内容框（assistant-step #F9F9F9，深色 #171717）',
  baseCss.includes('html:not([data-dcui-theme]) :is([data-chat-flow], [data-slot="conversation.chat.flow"]) [data-chat-flow-kind="assistant-step"] {') &&
  baseCss.includes('background:#F9F9F9 !important;') &&
  baseCss.includes('background:#171717 !important;'));

check('预设自定义含老插件 V4 档的行边框（callRow 圆角框 + 状态色 + 上下文注入框）',
  baseCss.includes('html:not([data-dcui-theme]) [data-chat-flow-kind="tool-call"] [class*="callRow"] {') &&
  baseCss.includes('box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l1,rgba(0,0,0,0.08));') &&
  baseCss.includes('data-dcui-tool-status="ok"') &&
  baseCss.includes('html:not([data-dcui-theme]) [data-context-injection-body] {'));

check('预设自定义折叠行带框（思考/工具调用/运行命令/读取图片 + 源代码横幅）',
  baseCss.includes('html:not([data-dcui-theme]) [data-disclosure-header] {') &&
  baseCss.includes('html:not([data-dcui-theme]) [data-disclosure-header]:hover {') &&
  baseCss.includes('html:not([data-dcui-theme]) [data-code-block-banner] {'));

check('5.8.0 折叠行框不撑破宿主固定高度（think 折叠态放开 height/contain）',
  baseCss.includes('html:not([data-dcui-theme]) [data-chat-flow] [data-variant="think"]:not([data-expanded]) {') &&
  baseCss.includes('contain: layout;'));
check('5.8.0 计时徽标绝对定位到主体最右侧（保留样式，不占行高）',
  baseCss.includes('html:not([data-dcui-theme]) [data-chat-flow] [data-state] > .dcui-block-clock {') &&
  baseCss.includes('position: absolute;'));

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const f of failures) console.log('  - ' + f);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 四套模板覆盖完整色板、色温符合平台、形状有差异、自由组合齐全');
}

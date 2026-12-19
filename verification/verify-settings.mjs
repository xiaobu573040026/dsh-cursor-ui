/**
 * 设置链路门禁：每一个开关都必须真的走到样式上。
 *
 * 为什么需要它：用户反馈"点了开关样式没反应"。查下来是两条链路都可能断：
 *   A. 值 -> DOM 属性：project() 有没有被调用、有没有被异步返回值覆盖
 *   B. DOM 属性 -> CSS：属性名对不对、有没有对应规则
 * 任何一环断了，表现都是"控制与实际不同步"，而且从界面上完全看不出是哪一环。
 *
 * 断言项：
 *   1. DEFAULTS 里每个键都在 project() 里有 setAttribute
 *   2. project() 里的每个 data-dcui-* 属性都有对应 CSS 规则
 *   3. update 链路经过 saveSettings（saveSettings 里调 project）
 *   4. loadSettings 内部不直接 project（防异步覆盖）
 *   5. 每个档位（compact/loose、sm/lg 等）都有独立规则
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSkinCss } from './lib/skin.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const client = readFileSync(join(PKG, 'lib', 'client.js'), 'utf8');
// 5.12.0：设置规则可以写在继承层（skin-base）或组件层，检查必须看整份皮肤
const css = readSkinCss();

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

// ── 1. DEFAULTS 的键必须都有投影 ─────────────────────────────────────
const defaultsBlock = client.match(/const DEFAULTS = \{([\s\S]*?)\};/);
const defaultKeys = defaultsBlock
  ? [...defaultsBlock[1].matchAll(/(\w+)\s*:/g)].map(m => m[1])
  : [];
check('解析出 DEFAULTS 键', defaultKeys.length > 0, defaultKeys.join(','));

// 9.6.1：新增设置键时必须同步 KEY_LABELS（否则已调整项/最近使用清单显示英文 key）
const keyLabelsBlock = client.match(/const KEY_LABELS = \{([\s\S]*?)\};/);
const keyLabels = keyLabelsBlock ? new Set([...keyLabelsBlock[1].matchAll(/"([\w-]+)":/g)].map(m => m[1])) : new Set();
const missingKeyLabels = defaultKeys.filter(k => !keyLabels.has(k));
check('每个设置键都有中文标签（KEY_LABELS）', !!keyLabelsBlock && missingKeyLabels.length === 0, missingKeyLabels.join(','));

// 9.7.2：搜索态 hide 的元素退出搜索后必须能被 48-panel-tabs 的 apply 恢复。
// 无 data-pane 的 .dcui-panel-tabs / .dcui-nav 必须在 26-search 的 applyPanelView 里显式 show。
const searchFnStart = client.indexOf('function applyPanelView(panel, q)');
const searchFn = searchFnStart >= 0 ? client.slice(searchFnStart, searchFnStart + 4000) : '';

// 9.8.1：层次一键方案三个 chip 的 patch 必须同时覆盖 4 个卡片层次键（否则点完旧档位残留）
const quickIdx = client.indexOf('层次一键方案');
const quickSeg = quickIdx >= 0 ? client.slice(quickIdx, quickIdx + 1500) : '';
check('层次一键方案覆盖 4 个卡片层次键',
  ['cardGap', 'cardTint', 'cardRadius', 'cardStroke'].every(k => quickSeg.includes(k)));

// 9.9.4：bubbleStyle / codeStyle 的 filled 档没有 CSS 规则（与 normal 视觉相同）→ 死档位，已删
// 9.9.5：font 的 sans 与 normal 同视（CSS 只 serif/mono）→ 死档位，已删
check('font 无死档位 sans', !/seg\('font'[^\n]*value: 'sans'/.test(client));
check('bubbleStyle/codeStyle 无死档位 filled', !/seg\('(?:bubbleStyle|codeStyle)'[^\n]*value: 'filled'/.test(client));
check('搜索态保留 panel-tabs/nav（无 data-pane 元素显式 show）',
  searchFn.includes("classList.contains('dcui-panel-tabs')") && searchFn.includes("classList.contains('dcui-nav')"));

const projectBlock = client.match(/function project\(value\) \{([\s\S]*?)\n    \}/);
const projectSrc = projectBlock ? projectBlock[1] : '';
check('解析出 project 函数', projectSrc.length > 0);

// 键 -> 属性名。驼峰要转短横线：codeStyle -> data-dcui-code-style。
// 直接拼会得到 data-dcui-codeStyle，和实际属性对不上，断言就会误报。
const attrFor = key => 'data-dcui-' + key.replace(/([A-Z])/g, '-$1').toLowerCase();
const missingProject = defaultKeys.filter(key => {
  if (key === 'widths') return false; // widths 走单独旁路，不投影
  return !projectSrc.includes(attrFor(key));
});
check('每个设置键都在 project() 里投影', missingProject.length === 0, missingProject.join(','));

// ── 2. 每个投影属性都要有 CSS 规则 ───────────────────────────────────
const projected = [...projectSrc.matchAll(/setAttribute\('(data-dcui-[\w-]+)'/g)].map(m => m[1]);
check('解析出投影属性', projected.length > 0, projected.join(','));

// skin 用 :not([data-dcui-skin="0"]) 形式，其余用 [data-dcui-X="档位"]；
// 行为开关（如 scroll-memo）可无 CSS——只要 client JS 里 getAttribute 消费即算使用（7.75.0）。
const clientDir = join(PKG, 'lib', 'client');
const jsAll = readdirSync(clientDir).map(f => readFileSync(join(clientDir, f), 'utf8')).join('\n');
const noRule = projected.filter(attr => {
  const re = new RegExp('\\[' + attr + '[\\]=]');
  return !re.test(css) && !jsAll.includes("getAttribute('" + attr + "')");
});
check('每个投影属性都有对应 CSS 规则', noRule.length === 0, noRule.join(','));

// ── 3. 每个档位都要有独立规则（默认档可缺省，等价于不加属性）────────
const tiers = {
  'data-dcui-body': ['sm', 'lg'],
  'data-dcui-leading': ['tight', 'loose'],
  'data-dcui-bubble': ['sm', 'lg'],
  'data-dcui-code': ['sm', 'lg'],
  'data-dcui-lane': ['narrow', 'wide'],
  'data-dcui-offscreen': ['1'],
  // 5.2.0 会话机制四维：normal 档不写属性，其余档位都要有独立 CSS 规则。
  'data-dcui-composer': ['outline', 'glow'],
  'data-dcui-status': ['dot', 'bar'],
  'data-dcui-timer': ['mono', 'pill'],
  'data-dcui-fx': ['rich'],
  // 5.9.0 字体与配色：背景 / 文字色 / 用户气泡四维
  'data-dcui-bg': ['paper', 'slate'],
  'data-dcui-ink': ['ink', 'soft'],
  'data-dcui-user-bg': ['tint', 'solid'],
  'data-dcui-user-ink': ['ink', 'light'],
  'data-dcui-user-fs': ['sm', 'lg'],
  'data-dcui-user-font': ['serif', 'mono'],
  'data-dcui-contrast': ['crisp'],
  // 5.12.0 细节与美化 8 维
  'data-dcui-accent': ['violet', 'green', 'amber', 'rose'],
  'data-dcui-link': ['plain', 'bold'],
  'data-dcui-table': ['grid', 'plain'],
  'data-dcui-title': ['sm', 'lg'],
  'data-dcui-bubble-max': ['narrow', 'wide'],
  'data-dcui-code-wrap': ['on'],
  'data-dcui-selection': ['accent'],
  'data-dcui-scrollbar': ['thin', 'hidden'],
  // 5.13.0 排版细节 8 维
  'data-dcui-radius': ['sm', 'lg', 'xl'],
  'data-dcui-quote': ['plain', 'bar', 'filled'],
  'data-dcui-thead': ['tinted', 'bold'],
  'data-dcui-marker': ['circle', 'arrow'],
  'data-dcui-emph': ['highlight', 'underline'],
  'data-dcui-code-max': ['420', '640'],
  'data-dcui-hide-clock': ['1'],
  'data-dcui-hide-status': ['1'],
  'data-dcui-font-name': ['1'], // 5.15.0
  'data-dcui-letter': ['tight', 'wide'],   // 5.16.0
  'data-dcui-para-gap': ['tight', 'loose'],
  'data-dcui-indent': ['1'],
  'data-dcui-img-max': ['none', '360', '240'], // 5.17.0
  'data-dcui-table-fs': ['sm', 'lg'],
  'data-dcui-quote-fs': ['sm', 'lg'],
  'data-dcui-focus': ['accent'],
  'data-dcui-heading-rule': ['1'],
  'data-dcui-density': ['compact', 'loose'], // 5.18.0
  'data-dcui-code-header': ['hide'],
  'data-dcui-code-lh': ['tight', 'loose'], // 5.19.0
  'data-dcui-hide-think': ['1'], // 5.21.0
  'data-dcui-hide-tool': ['1'], // 5.21.0
  'data-dcui-hr-style': ['dashed', 'none'], // 5.22.0
  'data-dcui-list-indent': ['tight', 'loose'],
  'data-dcui-table-pad': ['tight', 'loose'],
  'data-dcui-heading-weight': ['light', 'bold'],
  'data-dcui-code-pad': ['tight', 'loose'],
  'data-dcui-code-inline': ['box', 'plain'], // 5.25.0
  'data-dcui-img-radius': ['none', 'sm', 'lg'],
  'data-dcui-li-gap': ['tight', 'loose'],
  'data-dcui-link-hover': ['none', 'bold'],
  'data-dcui-heading-gap': ['tight', 'loose'],
  'data-dcui-code-radius': ['sm', 'lg'], // 5.26.0
  'data-dcui-table-radius': ['sm', 'lg'],
  'data-dcui-quote-radius': ['sm', 'lg'],
  'data-dcui-input-radius': ['sm', 'lg'],
  'data-dcui-code-font': ['serif', 'sans'],
  'data-dcui-bubble-pad': ['tight', 'loose'], // 5.27.0
  'data-dcui-scrollbar-color': ['accent', 'muted'],
  'data-dcui-link-color': ['ink', 'muted'],
  'data-dcui-quote-italic': ['1'],
  'data-dcui-heading-letter': ['tight', 'wide'],
  'data-dcui-code-ink': ['accent', 'muted'], // 5.28.0
  'data-dcui-img-hover': ['1'],
  'data-dcui-quote-ink': ['accent', 'muted'],
  'data-dcui-heading-color': ['accent', 'muted'],
  'data-dcui-table-hover': ['1'],
  'data-dcui-body-weight': ['medium', 'semibold'], // 5.29.0
  'data-dcui-timer-fs': ['sm', 'lg'],
  'data-dcui-bubble-glow': ['1'],
  'data-dcui-img-border': ['1'],
  'data-dcui-code-shadow': ['1'],
  'data-dcui-list-bullet': ['accent', 'muted'], // 5.30.0
  'data-dcui-hr-width': ['short', 'full'],
  'data-dcui-img-width': ['80', '60'],
  'data-dcui-quote-border': ['thin', 'thick'],
  'data-dcui-link-underline': ['thin', 'thick'],
  'data-dcui-hr-color': ['accent', 'muted'], // 5.33.0
  'data-dcui-img-shadow': ['1'],
  'data-dcui-cell-valign': ['top', 'middle'],
  'data-dcui-para-indent': ['1'],
  'data-dcui-ol-style': ['roman', 'alpha'],
  'data-dcui-img-align': ['center'], // 5.35.0
  'data-dcui-quote-pad': ['compact', 'roomy'],
  'data-dcui-table-border': ['accent', 'muted'],
  'data-dcui-heading-upper': ['1'],
  'data-dcui-para-align': ['justify'],
  'data-dcui-emph-color': ['accent'], // 5.36.0
  'data-dcui-link-weight': ['medium', 'semibold'],
  'data-dcui-th-align': ['center'],
  'data-dcui-hr-gap': ['tight', 'loose'],
  'data-dcui-heading-align': ['center'],
  'data-dcui-table-head-upper': ['1'], // 5.37.0
  'data-dcui-bubble-border': ['1'],
  'data-dcui-code-weight': ['medium'],
  'data-dcui-img-opacity': ['dim'],
  'data-dcui-hr-thick': ['1'],
  'data-dcui-emph-weight': ['bold'], // 5.38.0
  'data-dcui-code-border': ['1'],
  'data-dcui-marker-size': ['sm', 'lg'],
  'data-dcui-heading-italic': ['1'],
  'data-dcui-mark-style': ['accent', 'none'],
  'data-dcui-table-tabular': ['1'], // 5.39.0
  'data-dcui-table-head-weight': ['bold'],
  'data-dcui-code-tab-size': ['4', '8'],
  'data-dcui-hr-soft': ['1'],
  'data-dcui-heading-upper': ['1'],
  'data-dcui-heading-gradient': ['accent', 'rainbow'], // 5.40.0
    'data-dcui-bubble-float': ['1'],
  'data-dcui-code-shine': ['1'],
  'data-dcui-status-pulse': ['1'],
  'data-dcui-caret-beat': ['1'], // 5.41.0
  'data-dcui-msg-enter': ['1'],
  'data-dcui-scroll-fade': ['1'],
  'data-dcui-mark-glow': ['1'],
  'data-dcui-bubble-tilt': ['1'],
  'data-dcui-caret-theme': ['accent'], // 5.42.0
  'data-dcui-fold-smooth': ['1'],
  'data-dcui-image-filter': ['gray', 'sepia'], // 5.45.0
  'data-dcui-bubble-inset': ['1'],
  'data-dcui-heading-underline': ['1'],
  'data-dcui-code-line-hover': ['1'],
  'data-dcui-table-stripe': ['1'],
  'data-dcui-code-lang': ['1'], // 5.46.0
  'data-dcui-quote-bg': ['1'],
  'data-dcui-link-italic': ['1'],
  'data-dcui-img-frame': ['1'],
  'data-dcui-bubble-edge': ['1'],
  'data-dcui-list-dash': ['dash', 'dot'], // 5.49.0
  'data-dcui-code-glow': ['1'],
  'data-dcui-heading-mono': ['1'],
  'data-dcui-link-arrow': ['1'],
  'data-dcui-scroll-glow': ['1'],
  'data-dcui-pop-glass': ['glass','ghost'], // 5.51.0
  'data-dcui-pop-pos': ['left','right'],
  'data-dcui-bubble-noise': ['1'], // 5.55.0
  'data-dcui-clock-fs': ['sm', 'lg'],
  'data-dcui-status-pos': ['top', 'inline'],
  'data-dcui-sel-bg': ['1'],
  'data-dcui-focus-ring': ['1'],
  'data-dcui-kbd-style': ['keycap'], // 5.56.0
  'data-dcui-details-style': ['1'],
  'data-dcui-error-tint': ['1'],
  'data-dcui-high-contrast': ['on', 'system'], // 5.58.0
  'data-dcui-placeholder-tone': ['accent', 'soft'], // 5.60.0
  'data-dcui-history-tone': ['faint'],
  'data-dcui-card-gap': ['tight', 'loose'], // 9.2.0 卡片层次
  'data-dcui-card-tint': ['soft', 'strong'],
  'data-dcui-card-radius': ['sm', 'lg'],
  'data-dcui-card-stroke': ['soft', 'strong'],
};
const missingTiers = [];
for (const [attr, values] of Object.entries(tiers)) {
  for (const value of values) {
    const re = new RegExp('\\[' + attr + '="' + value + '"\\]');
    if (!re.test(css)) missingTiers.push(attr + '=' + value);
  }
}
check('每个档位都有独立规则', missingTiers.length === 0, missingTiers.join(','));

// ── 3b. 层叠顺序：skin-base 的自由维度变量必须压过模板层 ────────────
// 组件层（05-theme-*.css）在 skin-base 之后拼进同一份 skin；模板变量写在 html[data-dcui-theme] body（0,1,2），
// 与 text 里的 html[data-dcui-accent] body 特异性相同，后写作者胜 → 用户手动改的强调色会被模板压回。
// 只有带 !important 才真的是「手动覆盖模板」。5.32.0 实测踩过：模板选中 + accent=violet，--dcui-accent 仍是模板色。
const baseCss = readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
const themeCss = readFileSync(join(PKG, 'assets', 'css', 'conversation', '05-theme-conversation.css'), 'utf8') + '\n' + readFileSync(join(PKG, 'assets', 'css', 'global', '05-theme-global.css'), 'utf8');
const themeVars = new Set([...themeCss.matchAll(/(--dcui-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
const sameSpec = [];
for (const m of baseCss.matchAll(/html\[data-dcui-[a-z0-9-]+="[^"]+"\] body \{([^}]*)\}/g)) {
  for (const d of m[1].matchAll(/(--dcui-[a-z0-9-]+)\s*:[^;]+;/g)) {
    if (themeVars.has(d[1]) && !d[0].includes('!important')) sameSpec.push(d[1]);
  }
}
check('自由维度变量压过模板（同特异性需 !important）', sameSpec.length === 0, sameSpec.join(','));

// ── 4. 更新链路：update -> saveSettings -> project ──────────────────
const saveBlock = client.match(/async function saveSettings\(patch\) \{([\s\S]*?)\n    \}/);
check('saveSettings 内部调用 project', !!saveBlock && saveBlock[1].includes('project('));
check('update 调用 saveSettings', /const update = useCallback[\s\S]{0,400}saveSettings\(/.test(client));

// ── 5. 防异步覆盖：loadSettings 内部不得直接 project ────────────────
// 用"从 loadSettings 到 saveSettings 之间"作为函数体范围，比数缩进可靠。
const loadStart = client.indexOf('async function loadSettings(');
const saveStart = client.indexOf('async function saveSettings(');
const loadBody = loadStart >= 0 && saveStart > loadStart
  ? client.slice(loadStart, saveStart)
  : '';
check('解析出 loadSettings 函数体', loadBody.length > 0, loadBody.length + ' chars');
check('loadSettings 不直接 project（防旧值覆盖新值）',
  loadBody.length > 0 && !loadBody.includes('project('),
  loadBody.includes('project(') ? 'loadSettings 内部仍有 project()，会覆盖用户刚设的值' : 'clean');

// 调用方要在 touched 保护之后才 project
check('touched 保护同时覆盖 setValue 与 project',
  /touched\.current\) return;[\s\S]{0,200}project\(/.test(client));

check('整体风格基底固定为小布样式方案', client.includes('小布样式方案') && client.includes('theme:') && !client.includes("value: 'default', label: '预设自定义'"));

// ── 6.0.0：数值档位变量必须同时写 body（:root, body 的默认值会把只写在 html 上的值盖掉）
const dims = ['body', 'leading', 'code', 'bubble', 'lane', 'msg'];
const missingBodyDim = dims.filter(dim => !new RegExp('html\\[data-dcui-' + dim + '="[^"]+"\\][^{]*body\\b').test(css));
check('数值档位规则同时写到 body', missingBodyDim.length === 0, missingBodyDim.join(','));

check('系统偏好适配', css.includes('prefers-reduced-transparency') && css.includes('prefers-reduced-data'));

// 6.9.0 真最近使用：update 广播 + recent 时间队列
const cli = f => readFileSync(join(PKG, 'lib/client', f), 'utf8');
const setSrc = cli('23-settings.js');
const recentSrc = cli('31-recent.js');
check('update广播键变更', setSrc.includes("'dcui:key-changed'") && setSrc.includes('Object.keys(patch)'));
check('recent按时间队列去重', recentSrc.includes("'dcui:key-changed'") && recentSrc.includes('arr.indexOf(k) === i') && recentSrc.includes('RECENT_MAX'));

// 9.9.8 审计：多开关写同一 CSS 属性必须聚合（否则后写者吞掉前一个）
const BS3 = 'var(--dcui-bs-glow, 0 0 transparent), var(--dcui-bs-inset, 0 0 transparent), var(--dcui-bs-edge, 0 0 transparent)';
check('bubble 三联 box-shadow 聚合（glow+inset+edge 同表达式 ×3）', css.split(BS3).length - 1 >= 3, String(css.split(BS3).length - 1));
check('code box-shadow 聚合（shadow+glow）', css.includes('var(--dcui-cs-shadow, 0 0 transparent), var(--dcui-cs-glow, 0 0 transparent)'));
check('img box-shadow 聚合（shadow+frame）', css.includes('var(--dcui-img-sh, 0 0 transparent), var(--dcui-img-fr, 0 0 transparent)'));
check('selBg 覆盖 selection=accent 的白字（补 color: var(--dcui-fg)）', /data-dcui-sel-bg="1"[^{]*\{[^}]*color:\s*var\(--dcui-fg\)/.test(css));

// 9.9.9：隐式优先级显式化（细项设置覆盖档位：顺序类 / !important 类）
const at = s => css.indexOf(s);
check('linkWeight 在 link=bold 之后（细项优先）', at('data-dcui-link-weight="medium"') > at('data-dcui-link="bold"') && at('data-dcui-link="bold"') > 0);
check('quoteInk 在 quote 档之后（细项优先）', at('data-dcui-quote-ink="accent"') > at('data-dcui-quote="plain"') && at('data-dcui-quote="plain"') > 0);
check('tableHeadWeight 在 thead=bold 之后（细项优先）', at('data-dcui-table-head-weight="bold"') > at('data-dcui-thead="bold"') && at('data-dcui-thead="bold"') > 0);
check('emphWeight 在 emph=underline 之后（细项优先）', at('data-dcui-emph-weight="bold"') > at('data-dcui-emph="underline"') && at('data-dcui-emph="underline"') > 0);
check('placeholderTone 用 !important 压过 placeholderFade', /data-dcui-placeholder-tone="accent"[^}]*!important/.test(css));
check('codeBorder 用 !important 压过 codeStyle=flat', /data-dcui-code-border="1"[^}]*!important/.test(css));
check('quote 档位 !important 优先于 quoteBg', /data-dcui-quote="plain"[^}]*!important/.test(css) && !/data-dcui-quote-bg="1"[^}]*!important/.test(css));

// 9.9.11：搜索支持英文设置键名（matchSearch 查 KEY_LABELS 反查中文标签）
check('搜索支持英文设置键名（matchSearch 查 KEY_LABELS）', client.includes('Object.keys(KEY_LABELS)') && client.includes('k.toLowerCase() === term'));

// 9.9.12：组合优先级契约（隐式变显式）
check('codeHeader=hide 压过 codeLang（hide !important，codeLang 无 !important）', /data-dcui-code-header="hide"[^}]*!important/.test(css) && !/data-dcui-code-lang="1"[^}]*!important/.test(css));
check('userBg=tint 覆盖 bubbleStyle 的 --dcui-msg-bg（tint 规则在后）', css.indexOf('data-dcui-user-bg="tint"') > css.indexOf('--dcui-msg-bg: transparent'));
check('bubbleStyle=outlined 的描边不受 userBg 影响（规则体含 border）', /data-dcui-bubble-style="outlined"\]\s*\[data-chat-flow\]\s*\[data-chat-flow-kind="user"\]\s*\[data-message-bubble\]\s*\{[^}]*border/.test(css));

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 六个设置项的 值→属性→CSS 链路完整');
}

/**
 * 结构门禁：保证插件真的保持"多文件、单文件职责单一"。
 *
 * 为什么需要它：拆完不设门禁，几个月后某个紧急修复会把逻辑又塞回入口文件，
 * 然后一切回到"700 行一个文件、改一处不知道影响哪里"的老路。
 * 这条门禁用数字把边界钉住。
 *
 * 断言项：
 *   1. host 半部拆成 >= 6 个文件，入口 <= 40 行
 *   2. 每个 host 模块 <= 150 行
 *   3. client 半部拆成 >= 12 个模块，每个 <= 250 行
 *   4. 组件层 CSS >= 8 个文件，每个 <= 250 行
 *   5. lib/client.js 带 BUILD ARTIFACT 标记（是产物不是源码）
 *   6. 产物与源码一致（bundle --check）
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

const lines = p => readFileSync(p, 'utf8').split(/\r?\n/).length;
const listJs = dir => (existsSync(dir) ? readdirSync(dir).filter(n => n.endsWith('.js')).sort() : []);

// ── host ────────────────────────────────────────────────────────────────
const entry = join(PKG, 'lib', 'index.js');
const hostDir = join(PKG, 'lib', 'host');
const hostFiles = listJs(hostDir);
const entryLines = lines(entry);

check('host 入口存在', existsSync(entry));
check('host 入口 <= 40 行（只做组装）', entryLines <= 40, entryLines + ' lines');
check('host 拆成 >= 6 个模块', hostFiles.length >= 6, hostFiles.length + ' files');
const hostBig = hostFiles.filter(f => lines(join(hostDir, f)) > 150).map(f => f + '=' + lines(join(hostDir, f)));
check('每个 host 模块 <= 150 行', hostBig.length === 0, hostBig.join(', '));

// ── client ──────────────────────────────────────────────────────────────
const clientDir = join(PKG, 'lib', 'client');
const clientFiles = listJs(clientDir);
check('client 拆成 >= 12 个模块', clientFiles.length >= 12, clientFiles.length + ' files');
const clientBig = clientFiles.filter(f => lines(join(clientDir, f)) > 250).map(f => f + '=' + lines(join(clientDir, f)));
check('每个 client 模块 <= 250 行', clientBig.length === 0, clientBig.join(', '));

const bundlePath = join(PKG, 'lib', 'client.js');
const bundle = readFileSync(bundlePath, 'utf8');
check('lib/client.js 标记为构建产物', bundle.includes('BUILD ARTIFACT'));
check('产物注明重建命令', bundle.includes('node build/bundle-client.mjs'));

// ── css ─────────────────────────────────────────────────────────────────
// 样式层分三处：根目录（00-tokens）→ global/（全局皮肤）→ conversation/（会话样式）。
// 顺序必须与 host 的 ownLayerFiles() 一致。
const cssDir = join(PKG, 'assets', 'css');
const cssNamesIn = dir => (existsSync(dir) ? readdirSync(dir).filter(n => n.endsWith('.css')).sort() : []);
const CSS_LAYERS = ['global', 'conversation'];
const cssFiles = [
  ...cssNamesIn(cssDir),
  ...CSS_LAYERS.flatMap(layer => cssNamesIn(join(cssDir, layer)).map(name => layer + '/' + name)),
];
const EXPECTED_CSS = [
  '00-tokens.css',
  'global/05-theme-global.css', 'global/10-chip.css', 'global/20-popover.css',
  'global/30-controls.css', 'global/40-list.css', 'global/50-clock.css', 'global/70-overlay.css',
  'global/80-global-chrome.css', 'global/85-window.css',
  'conversation/05-theme-conversation.css', 'conversation/60-content.css',
  'conversation/80-theme-decor.css', 'conversation/85-host-content.css', 'conversation/90-compose.css',
  'conversation/91-composer.css', 'conversation/92-status.css',
  'conversation/93-timer.css', 'conversation/94-motion.css', 'conversation/96-preset-v4.css',
  'conversation/97-rich-content.css', 'conversation/98-unified-card.css',
];
check('组件层拆成 >= 8 个文件', cssFiles.length >= 8, cssFiles.length + ' files');
const cssDelta = cssFiles.filter(f => !EXPECTED_CSS.includes(f)).concat(EXPECTED_CSS.filter(f => !cssFiles.includes(f)));
check('CSS 文件清单符合分层约定', cssDelta.length === 0 && cssFiles.length === EXPECTED_CSS.length, cssDelta.join(', '));
check('旧平铺主题文件已移除', !['05-themes.css', '86-theme-text.css', '87-theme-surface.css'].some(n => existsSync(join(cssDir, n))));
// global/05-theme-global.css 与 conversation/05-theme-conversation.css 由
// build/gen-themes.mjs 生成，体量由生成器决定，不受手工文件的行数预算约束。
const GENERATED_CSS = new Set(['global/05-theme-global.css', 'conversation/05-theme-conversation.css']);
const cssBig = cssFiles
  .filter(f => !GENERATED_CSS.has(f))
  .filter(f => lines(join(cssDir, f)) > 250)
  .map(f => f + '=' + lines(join(cssDir, f)));
check('每个手写 CSS 文件 <= 250 行', cssBig.length === 0, cssBig.join(', '));

// ── 产物与源码一致 ──────────────────────────────────────────────────────
let bundleOk = false;
let bundleMsg = '';
try {
  bundleMsg = execFileSync(process.execPath, [join(PKG, 'build', 'bundle-client.mjs'), '--check'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  bundleOk = true;
} catch (error) {
  bundleMsg = String(error.stdout || error.stderr || error.message).trim().split('\n')[0];
}
check('client 产物与源码一致（bundle --check）', bundleOk, bundleMsg);

// 7.68.0 成熟度审计：投影属性必须有 CSS 引用（防「拨了没反应」的死开关）
{
  const attrs = new Set();
  for (const f of readdirSync(join(PKG, 'lib', 'client'))) {
    const src = readFileSync(join(PKG, 'lib', 'client', f), 'utf8');
    for (const m of src.matchAll(/'data-dcui-([a-z0-9-]+)'/g)) attrs.add(m[1]);
  }
  let css = readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
  for (const layer of ['global', 'conversation']) {
    const dir = join(PKG, 'assets', 'css', layer);
    if (existsSync(dir)) for (const f of readdirSync(dir)) css += readFileSync(join(dir, f), 'utf8');
  }
  const SENTINEL = new Set(['live']); // skin-watch 脚本哨兵，非视觉开关
  // JS 消费同样算引用：行为开关（如 scroll-memo）只在 client 里 getAttribute，无 CSS 规则。
  let jsSrc = '';
  for (const f of readdirSync(join(PKG, 'lib', 'client'))) jsSrc += readFileSync(join(PKG, 'lib', 'client', f), 'utf8');
  const usedByJs = a => jsSrc.includes("getAttribute('data-dcui-" + a + "')");
  const dead = [...attrs].filter(a => !SENTINEL.has(a) && !new RegExp('\\[data-dcui-' + a + '[\\]\\[=\\s,]').test(css) && !css.includes('data-dcui-' + a + ']') && !css.includes('data-dcui-' + a + '=') && !css.includes('attr(data-dcui-' + a + ')') && !usedByJs(a)).sort();
  check('死开关审计（投影属性有 CSS 引用 / attr / JS getAttribute / 哨兵豁免）', dead.length === 0, dead.join(', '));
}
// 7.68.0 预设引用审计：BUI_PRESETS 引用的设置键必须存在于 DEFAULTS（防预设静默失效）
{
  const constSrc = readFileSync(join(PKG, 'lib', 'client', '00-constants.js'), 'utf8');
  const keys = new Set([...constSrc.matchAll(/^\s{2}(\w+):/gm)].map(m => m[1]));
  const wsSrc = readFileSync(join(PKG, 'lib', 'client', '40-workspace.js'), 'utf8');
  const block = wsSrc.slice(wsSrc.indexOf('BUI_PRESETS'));
  const meta = new Set(['name', 'desc', 'theme', 'id', 'label', 'icon']);
  const refs = [...new Set([...block.matchAll(/(\w+):\s*['\"]/g)].map(m => m[1]))].filter(k => !meta.has(k) && /^[a-z]/i.test(k) && k.length > 2);
  const unknown = refs.filter(k => !keys.has(k)).sort();
  check('预设引用键全部存在于 DEFAULTS', unknown.length === 0, unknown.join(', '));
}

console.log('');
if (failures.length) {
  console.log('RESULT: FAIL (' + failures.length + ')');
  for (const failure of failures) console.log('  - ' + failure);
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS — 模块化结构成立，产物与源码同步');
}

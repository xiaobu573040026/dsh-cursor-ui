/**
 * 四套主题色板生成器。
 *
 * 为什么用生成而不是手写：每套要覆盖 60 个 static 色板值（16 neutral + 22 bluish
 * + 12 blue + 10 deepseek），四套就是 240 个。手写既不可能保持一致，也没法调参。
 *
 * 方法：以宿主色板为基准，对每个颜色做 HSL 变换：
 *   - hueShift   色相偏移（度）
 *   - satScale   饱和度倍率
 *   - lightShift 明度偏移（百分点）
 * 这样能保持明度关系（对比度不塌），只换气质。
 *
 * 关键前提（实测）：--dsw-static-* 在浅色/深色主题下取值完全相同，
 * 它是"绝对色板"；主题差异来自 alias 的映射。所以覆盖 static 不会破坏明暗模式。
 *
 * 用法：node build/gen-themes.mjs [--check]
 *   --check 只比较生成结果与磁盘是否一致，不写盘（供门禁使用）。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, '..');
const HOST = resolve(PKG, '..', 'dsh-cursor', 'research', 'host-source-v2.26.0', 'design-platform.css');
const OUT_GLOBAL = join(PKG, 'assets', 'css', 'global', '05-theme-global.css');
const OUT_CONVERSATION = join(PKG, 'assets', 'css', 'conversation', '05-theme-conversation.css');

// ── HSL 工具 ────────────────────────────────────────────────────────────
function parseRgb(value) {
  const m = String(value).match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h * 360, s * 100, l * 100];
}
function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = t => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(hue(h + 1 / 3) * 255), Math.round(hue(h) * 255), Math.round(hue(h - 1 / 3) * 255)];
}
function transform(rgb, { hueShift = 0, hueSet, satScale = 1, lightShift = 0, satFloor = 0 }) {
  const [h, s, l] = rgbToHsl(rgb);
  // 极黑极白不做色相/饱和变换，否则会脏
  if (l <= 2 || l >= 98) return rgb;
  const nextS = Math.max(satFloor, Math.min(100, s * satScale));
  const nextL = Math.max(0, Math.min(100, l + lightShift));
  /*
   * 中性色必须用 hueSet（绝对目标色相），不能用 hueShift（偏移）。
   * 宿主中性色相本身在 220° 左右（蓝灰）；对 Claude 加 +28° 会落到 248°（蓝紫），
   * 实测产出 rgb(127,125,144) —— B 通道最高，是紫灰而不是暖灰。
   * 彩度色（blue/deepseek）反过来必须用 hueShift：它们色相明确，绝对设色会变灰。
   */
  const nextH = hueSet === undefined ? h + hueShift : hueSet;
  return hslToRgb([nextH, nextS, nextL]);
}

// ── 四套模板的变换参数 ──────────────────────────────────────────────────
//
// 每套不是"随便偏一点色相"，而是对应各自平台的真实色彩语言：
//   Cursor  VS Code Dark+：中性偏冷、饱和度低（专业 IDE 的克制）
//   Codex   OpenAI 终端：几乎无色、对比最高（黑得干净）
//   Claude  Anthropic：明确暖调（纸感），饱和度略高
//   Gemini  Google Material：冷蓝调，饱和度中等
const THEMES = {
  cursor: {
    label: 'Cursor',
    // 冷灰、几乎无色 —— VS Code 的中性界面本身就很克制
    ramp: { hueSet: 220, satScale: 0.30, lightShift: 0, satFloor: 0 },
    // 彩度族跟随 accent 的色相（VS Code 蓝 213°），保持饱和度
    blue: { hueSet: 213, satScale: 1, lightShift: 0 },
    deepseek: { hueSet: 213, satScale: 1, lightShift: 0 },
    accent: 'rgb(55, 148, 255)',
    accentDeep: 'rgb(14, 99, 156)',
    done: 'rgb(137, 209, 133)',
  },
  codex: {
    label: 'Codex',
    // 比 Cursor 更暗、更接近纯灰：OpenAI 终端的高对比观感
    ramp: { hueSet: 220, satScale: 0.12, lightShift: -4, satFloor: 0 },
    // OpenAI 绿 165°
    blue: { hueSet: 165, satScale: 0.95, lightShift: 0 },
    deepseek: { hueSet: 165, satScale: 0.95, lightShift: 0 },
    accent: 'rgb(16, 163, 127)',
    accentDeep: 'rgb(13, 138, 106)',
    done: 'rgb(16, 163, 127)',
  },
  claude: {
    label: 'Claude',
    // 暖灰：目标色相 32°（赤陶方向），并把饱和度下限抬到 14%
    // 只做倍率不够 —— 中性色原本饱和度只有 2~4%，乘以 2 仍然是灰。
    ramp: { hueSet: 32, satScale: 2.4, lightShift: 1, satFloor: 14 },
    // 赤陶橙 20°
    blue: { hueSet: 20, satScale: 0.9, lightShift: 0 },
    deepseek: { hueSet: 20, satScale: 0.9, lightShift: 0 },
    accent: 'rgb(217, 119, 87)',
    accentDeep: 'rgb(192, 95, 63)',
    done: 'rgb(143, 95, 58)',
  },
  gemini: {
    label: 'Gemini',
    // 冷蓝灰：目标色相 222°，饱和度下限 9%
    ramp: { hueSet: 222, satScale: 1.7, lightShift: 0, satFloor: 9 },
    // Google 蓝 217°
    blue: { hueSet: 217, satScale: 1, lightShift: 0 },
    deepseek: { hueSet: 217, satScale: 1, lightShift: 0 },
    accent: 'rgb(66, 133, 244)',
    accentDeep: 'rgb(26, 115, 232)',
    done: 'rgb(52, 168, 83)',
  },
};

// ── 从宿主源码提取基准色板 ──────────────────────────────────────────────
if (!existsSync(HOST)) {
  console.error('host design-platform.css not found: ' + HOST);
  process.exit(1);
}
const hostCss = readFileSync(HOST, 'utf8');
const base = new Map();
for (const m of hostCss.matchAll(/(--dsw-static-(?:neutral(?:-bluish)?|blue|deepseek)-[a-z0-9]+):\s*([^;]+);/g)) {
  if (!base.has(m[1])) base.set(m[1], m[2].trim());
}
const famOf = name => {
  if (name.startsWith('--dsw-static-neutral-bluish-')) return 'ramp';
  if (name.startsWith('--dsw-static-neutral-')) return 'ramp';
  if (name.startsWith('--dsw-static-blue-')) return 'blue';
  return 'deepseek';
};
const order = ['neutral', 'neutral-bluish', 'blue', 'deepseek'];
const sortKey = name => {
  const fam = famOf(name);
  const idx = name.startsWith('neutral-bluish') ? 1 : name.startsWith('--dsw-static-neutral-') ? 0 : fam === 'blue' ? 2 : 3;
  return [idx, name];
};

// ── 生成 ────────────────────────────────────────────────────────────────
// 形状与排版：色板之外的另一半差异来源。
// 只换色不换形，四套仍然会"看起来差不多" —— 圆角、字号、行高、列宽、消息间距
// 共同决定界面的疏密气质。
const SHAPE = {
  cursor: { panel: '8px', sm: '4px', bubble: '8px', body: '14px', leading: '1.5', code: '12px', lane: '860px', msgGap: '14px',
    composer: '20px', bubbleTail: '0px', bubbleMax: 'min(640px, 85%)', codeRadius: '4px',
    shimmer: '2s', durFast: '90ms', durNormal: '140ms', durSlow: '200ms', ease: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  codex: { panel: '8px', sm: '6px', bubble: '8px', body: '15px', leading: '1.6', code: '13px', lane: '820px', msgGap: '16px',
    composer: '0px', bubbleTail: '0px', bubbleMax: '85%', codeRadius: '0px',
    shimmer: '2s', durFast: '90ms', durNormal: '140ms', durSlow: '200ms', ease: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  claude: { panel: '12px', sm: '8px', bubble: '16px', body: '16px', leading: '1.7', code: '14px', lane: '720px', msgGap: '22px',
    composer: '14px', bubbleTail: '0px', bubbleMax: '85%', codeRadius: '12px',
    shimmer: '3s', durFast: '120ms', durNormal: '200ms', durSlow: '450ms', ease: 'cubic-bezier(0.165, 0.84, 0.44, 1)' },
  gemini: { panel: '16px', sm: '12px', bubble: '20px', body: '16px', leading: '1.55', code: '14px', lane: '800px', msgGap: '20px',
    composer: '26px', bubbleTail: '4px', bubbleMax: '80%', codeRadius: '12px',
    shimmer: '1.2s', durFast: '100ms', durNormal: '150ms', durSlow: '200ms', ease: 'cubic-bezier(0.4, 0, 0.2, 1)' },
};

// ── global 层：四套色板 + alias 表面/文字/边框覆盖 ───────────────────────
const globalLines = [];
globalLines.push('/* L2 - themes -- global/05-theme-global');
globalLines.push(' *');
globalLines.push(' * GENERATED FILE -- edit build/gen-themes.mjs, then run:');
globalLines.push(' *   node build/gen-themes.mjs');
globalLines.push(' *');
globalLines.push(' * Global skin layer: four platform presets, each overriding the full static');
globalLines.push(' * colour ramps (16 neutral + 22 neutral-bluish + 12 blue + 10 deepseek = 60');
globalLines.push(' * tokens), plus the alias surface/text/border overrides.');
globalLines.push(' *');
globalLines.push(' * Why the whole ramp and not just an accent colour: the host derives every');
globalLines.push(' * alias token (background, text, border, markdown) from these ramps. Overriding');
globalLines.push(' * only the accent leaves the surface/text/border untouched, so all four presets');
globalLines.push(' * end up looking the same -- which is exactly the complaint that started this.');
globalLines.push(' *');
globalLines.push(' * Safety: --dsw-static-* resolves to the same value in light and dark themes');
globalLines.push(' * (verified in design-platform.css); theme differences come from alias mapping.');
globalLines.push(' * So overriding the ramps cannot break light/dark, as long as lightness is kept.');
globalLines.push(' * Each preset therefore only shifts hue/saturation, never inverts lightness.');
globalLines.push(' */');
globalLines.push('');

for (const [id, theme] of Object.entries(THEMES)) {
  globalLines.push('/* ' + theme.label + ' */');
  /*
   * 必须落在 body 上，不能落在 html 上。
   *
   * 宿主把 --dsw-static-* 定义在 body 选择器里（design-platform.css 第 4 行 body { ... }）。
   * 变量继承规则：元素自身的声明永远覆盖从祖先继承来的值。
   * 所以写在 html 上的覆盖对 body 及其后代完全无效 —— 之前 60 个色板 token 全部白写，
   * 表现就是"切换模板只有悬浮窗按钮变色"（那个用 --dcui-accent，走的是 :root 继承）。
   *
   * html[data-dcui-theme="x"] body 的优先级 (0,1,1) 高于宿主的 body (0,0,1)，
   * 才能真的压过它。
   */
  globalLines.push('html[data-dcui-theme="' + id + '"] body {');
  const names = [...base.keys()].sort((a, b) => {
    const [ai, an] = sortKey(a), [bi, bn] = sortKey(b);
    return ai - bi || an.localeCompare(bn);
  });
  let lastFam = '';
  // 这三个由下面 accent 三行显式设定，循环里跳过 —— 否则同一变量在一个块里出现两次，
  // 后者虽然后赢，但读文件的人（和门禁的正则）会先匹配到前面那个错误值。
  const ACCENT_OWNED = new Set([
    '--dsw-static-blue-500',
    '--dsw-static-blue-600',
    '--dsw-static-deepseek-500',
  ]);
  for (const name of names) {
    if (ACCENT_OWNED.has(name)) continue;
    const fam = famOf(name);
    if (fam !== lastFam) {
      globalLines.push('  /* ' + (fam === 'ramp' ? 'neutral ramps' : fam === 'blue' ? 'blue ramp' : 'brand ramp') + ' */');
      lastFam = fam;
    }
    const rgb = parseRgb(base.get(name));
    if (!rgb) continue;
    const out = transform(rgb, theme[fam]);
    globalLines.push('  ' + name + ': rgb(' + out.join(', ') + ');');
  }
  globalLines.push('  --dcui-accent: ' + theme.accent + ';');
  globalLines.push('  --dsw-static-blue-500: ' + theme.accent + ';');
  globalLines.push('  --dsw-static-blue-600: ' + theme.accentDeep + ';');
  globalLines.push('  --dsw-static-deepseek-500: ' + theme.accent + ';');
  globalLines.push('  --dsw-alias-state-done-primary: ' + theme.done + ';');
  globalLines.push('}');
  globalLines.push('');
}

// ── alias 覆盖（原 86-theme-text.css + 87-theme-surface.css）────────────────
globalLines.push('/* ---------------------------------------------------------------------------');
globalLines.push(' * Alias overrides (formerly 86-theme-text.css and 87-theme-surface.css).');
globalLines.push(' *');
globalLines.push(' * 宿主的 --dsw-alias-* 语义色是独立定义的，不引用 --dsw-static-*，');
globalLines.push(' * 所以覆盖 static 色板传不到 alias 上 —— 表现就是「切模板只有按钮变色」。');
globalLines.push(' * 这里把组件用的 --dcui-fg-* 直接绑到 static 色板，并在模板作用域里');
globalLines.push(' * 直接接管 --dsw-alias-bg-* / border-*。明暗两套分别给档位。');
globalLines.push(' * ------------------------------------------------------------------------- */');
globalLines.push('');
globalLines.push('html[data-dcui-theme] body {');
globalLines.push('  --dcui-fg: var(--dsw-static-neutral-800, var(--dsw-alias-label-primary));');
globalLines.push('  --dcui-fg-muted: var(--dsw-static-neutral-600, var(--dsw-alias-label-secondary));');
globalLines.push('  --dcui-fg-faint: var(--dsw-static-neutral-500, var(--dsw-alias-label-tertiary));');
globalLines.push('}');
globalLines.push('');
globalLines.push('/* 深色模式：同一个色板在深底上要换亮档，否则文字糊成一片 */');
globalLines.push('@media (prefers-color-scheme: dark) {');
globalLines.push('  html[data-dcui-theme] body {');
globalLines.push('    --dcui-fg: var(--dsw-static-neutral-200, var(--dsw-alias-label-primary));');
globalLines.push('    --dcui-fg-muted: var(--dsw-static-neutral-300, var(--dsw-alias-label-secondary));');
globalLines.push('    --dcui-fg-faint: var(--dsw-static-neutral-400, var(--dsw-alias-label-tertiary));');
globalLines.push('  }');
globalLines.push('}');
globalLines.push('');
globalLines.push('html[data-dcui-theme] body {');
globalLines.push('  --dsw-alias-bg-base: var(--dsw-static-neutral-50);');
globalLines.push('  --dsw-alias-bg-layer-1: var(--dsw-static-neutral-100);');
// 宿主色阶是 neutral-00（两个 0），不是 neutral-0。写成 -0 会让这两条 alias
// 变成 invalid at computed-value time —— 凡是用 layer-2/3 的背景全部透明。
globalLines.push('  --dsw-alias-bg-layer-2: var(--dsw-static-neutral-00);');
globalLines.push('  --dsw-alias-bg-layer-3: var(--dsw-static-neutral-00);');
globalLines.push('  --dsw-alias-border-l1: var(--dsw-static-neutral-200);');
globalLines.push('  --dsw-alias-border-l2: var(--dsw-static-neutral-300);');
globalLines.push('  --dsw-alias-border-l4: var(--dsw-static-neutral-400);');
globalLines.push('}');
globalLines.push('');
globalLines.push('@media (prefers-color-scheme: dark) {');
globalLines.push('  html[data-dcui-theme] body {');
globalLines.push('    /* 色阶实测到 neutral-1000 为止，没有 950 —— 写 950 会让整条声明失效。 */');
globalLines.push('    --dsw-alias-bg-base: var(--dsw-static-neutral-1000);');
globalLines.push('    --dsw-alias-bg-layer-1: var(--dsw-static-neutral-900);');
globalLines.push('    --dsw-alias-bg-layer-2: var(--dsw-static-neutral-800);');
globalLines.push('    --dsw-alias-bg-layer-3: var(--dsw-static-neutral-700);');
globalLines.push('    --dsw-alias-border-l1: var(--dsw-static-neutral-800);');
globalLines.push('    --dsw-alias-border-l2: var(--dsw-static-neutral-700);');
globalLines.push('    --dsw-alias-border-l4: var(--dsw-static-neutral-600);');
globalLines.push('  }');
globalLines.push('}');
globalLines.push('');

// ── conversation 层：形状/排版变量 + 数值维度档位 ────────────────────────
const conversationLines = [];
conversationLines.push('/* L2 - themes -- conversation/05-theme-conversation');
conversationLines.push(' *');
conversationLines.push(' * GENERATED FILE -- edit build/gen-themes.mjs, then run:');
conversationLines.push(' *   node build/gen-themes.mjs');
conversationLines.push(' *');
conversationLines.push(' * Conversation layer: per-preset shape and typography variables plus the six');
conversationLines.push(' * numeric free-compose dimensions. Colour tokens live in');
conversationLines.push(' * global/05-theme-global.css.');
conversationLines.push(' */');
conversationLines.push('');

for (const [id, theme] of Object.entries(THEMES)) {
  conversationLines.push('/* ' + theme.label + ' */');
  // 形状与排版与色板同块时曾靠同一选择器保证优先级；拆层后仍用同一选择器。
  conversationLines.push('html[data-dcui-theme="' + id + '"] body {');
  const s = SHAPE[id];
  conversationLines.push('  /* shape and typography */');
  conversationLines.push('  --dcui-radius-panel: ' + s.panel + ';');
  conversationLines.push('  --dcui-radius-sm: ' + s.sm + ';');
  conversationLines.push('  --dcui-bubble-radius: ' + s.bubble + ';');
  conversationLines.push('  --dcui-body-fs: ' + s.body + ';');
  conversationLines.push('  --dcui-leading-normal: ' + s.leading + ';');
  conversationLines.push('  --dcui-code-fs: ' + s.code + ';');
  conversationLines.push('  --dcui-lane-max: ' + s.lane + ';');
  conversationLines.push('  --dcui-msg-gap: ' + s.msgGap + ';');
  conversationLines.push('  --dcui-composer-radius: ' + s.composer + ';');
  conversationLines.push('  --dcui-bubble-tail: ' + s.bubbleTail + ';');
  conversationLines.push('  --dcui-bubble-max: ' + s.bubbleMax + ';');
  conversationLines.push('  --dcui-code-radius: ' + s.codeRadius + ';');
  conversationLines.push('  --dcui-shimmer-dur: ' + s.shimmer + ';');
  conversationLines.push('  --dcui-dur-fast: ' + s.durFast + ';');
  conversationLines.push('  --dcui-dur-normal: ' + s.durNormal + ';');
  conversationLines.push('  --dcui-dur-slow: ' + s.durSlow + ';');
  conversationLines.push('  --dcui-ease: ' + s.ease + ';');
  conversationLines.push('}');
  conversationLines.push('');
}

// ── 自由组合维度 ────────────────────────────────────────────────────────
conversationLines.push('/* ---------------------------------------------------------------------------');
conversationLines.push(' * Free-compose dimensions.');
conversationLines.push(' *');
conversationLines.push(' * Written only when the user explicitly moves that control, so an untouched');
conversationLines.push(' * dimension keeps following the active preset. "normal" tiers are intentionally');
conversationLines.push(' * absent: not writing the attribute IS the "follow preset" state.');
conversationLines.push(' * ------------------------------------------------------------------------- */');
conversationLines.push('');
const DIMS = {
  body: { sm: '14px', lg: '18px' },
  leading: { tight: '1.45', loose: '1.8' },
  code: { sm: '11px', lg: '15px' },
  bubble: { sm: '10px', lg: '999px' },
  lane: { narrow: '620px', wide: '960px' },
  msg: { tight: '10px', loose: '28px' },
};
for (const [dim, tiers] of Object.entries(DIMS)) {
  for (const [tier, value] of Object.entries(tiers)) {
    const prop = dim === 'msg' ? '--dcui-msg-gap' : '--dcui-' + dim + (dim === 'lane' ? '-max' : dim === 'body' || dim === 'code' ? '-fs' : dim === 'leading' ? '-normal' : '-radius');
    conversationLines.push('html[data-dcui-' + dim + '="' + tier + '"], html[data-dcui-' + dim + '="' + tier + '"] body { ' + prop + ': ' + value + '; }');
  }
}
conversationLines.push('');

const globalOutput = globalLines.join('\n');
const conversationOutput = conversationLines.join('\n');
const checkMode = process.argv.includes('--check');
if (checkMode) {
  const stale = [];
  for (const [out, output] of [[OUT_GLOBAL, globalOutput], [OUT_CONVERSATION, conversationOutput]]) {
    const current = existsSync(out) ? readFileSync(out, 'utf8') : '';
    if (current.trim() !== output.trim()) stale.push(out);
  }
  if (stale.length === 0) {
    console.log('themes up to date (' + Object.keys(THEMES).length + ' presets, ' + base.size + ' ramp tokens each, 2 generated files)');
  } else {
    console.error('themes out of date -- run: node build/gen-themes.mjs');
    for (const file of stale) console.error('  stale: ' + file);
    process.exit(1);
  }
} else {
  mkdirSync(dirname(OUT_GLOBAL), { recursive: true });
  mkdirSync(dirname(OUT_CONVERSATION), { recursive: true });
  writeFileSync(OUT_GLOBAL, globalOutput, 'utf8');
  writeFileSync(OUT_CONVERSATION, conversationOutput, 'utf8');
  console.log('generated ' + OUT_GLOBAL);
  console.log('generated ' + OUT_CONVERSATION);
  console.log('  presets: ' + Object.keys(THEMES).join(', '));
  console.log('  ramp tokens per preset: ' + base.size);
}
/**
 * 门禁共用的样式加载器。
 *
 * 组件层已拆成 assets/css 分层：根目录（00-tokens）→ global/ → conversation/，
 * 每层按文件名排序即层内顺序。所有门禁都必须走这里，否则"脚本读的文件"和
 * "host 实际发送的文件"会分叉 —— 那正是最难查的一类假绿。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const PKG = resolve(HERE, '..', '..');

/** 与 host 的 CSS_LAYERS 保持一致：根目录 css 之后依次读取。 */
export const CSS_LAYERS = ['global', 'conversation'];

function cssNames(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(name => name.endsWith('.css')).sort();
}

/** 组件层文件清单（相对 assets/css 的路径，排序即层内顺序）。 */
export function componentFiles() {
  const dir = join(PKG, 'assets', 'css');
  if (!existsSync(dir)) return [];
  const files = [...cssNames(dir)];
  for (const layer of CSS_LAYERS) {
    for (const name of cssNames(join(dir, layer))) files.push(layer + '/' + name);
  }
  return files;
}

/** 组件层全文（L2）。 */
export function readComponentCss() {
  const dir = join(PKG, 'assets', 'css');
  const names = componentFiles();
  if (names.length > 0) {
    return names.map(name => readFileSync(join(dir, name), 'utf8')).join('\n');
  }
  // 兜底：旧布局的单文件
  return readFileSync(join(PKG, 'assets', 'skin.css'), 'utf8');
}

/** 继承层全文（原插件 702 条规则）。 */
export function readBaseCss() {
  return readFileSync(join(PKG, 'assets', 'skin-base.css'), 'utf8');
}

/** host 实际发送给页面的完整 CSS（继承层 + 组件层）。 */
export function readSkinCss() {
  return readBaseCss() + '\n' + readComponentCss();
}

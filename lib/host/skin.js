/**
 * 读样式：继承层 + 组件层（分层多文件）合成一份 CSS。
 *
 * 组件层读取顺序固定为：根目录 css（00-tokens）→ global/*.css → conversation/*.css，
 * 每层按文件名排序。缓存按所有参与文件的 mtime/size 组合失效 —— 改任何一个 css 文件，
 * 下一次请求就拿到新内容，不需要重启 DSH。这是调样式时唯一的迭代速度来源。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BASE_FILE, CSS_DIR, CSS_LAYERS, SKIN_FILE } from './paths.js';

let cache = { stamp: '', text: '' };

/** 目录下的 css 文件名（按文件名排序；目录不存在返回空）。 */
function cssNames(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(name => name.endsWith('.css')).sort();
}

/**
 * 组件层文件清单（排序即层内顺序）。
 * 根目录 → global → conversation；目录不存在时跳过该层。
 * 整个组件层都不存在时回退到旧的单文件 skin.css。
 */
export function ownLayerFiles() {
  if (existsSync(CSS_DIR)) {
    const files = [];
    for (const name of cssNames(CSS_DIR)) files.push({ name, path: join(CSS_DIR, name) });
    for (const layer of CSS_LAYERS) {
      const dir = join(CSS_DIR, layer);
      for (const name of cssNames(dir)) files.push({ name: layer + '/' + name, path: join(dir, name) });
    }
    if (files.length > 0) return files;
  }
  return existsSync(SKIN_FILE) ? [{ name: 'skin.css', path: SKIN_FILE }] : [];
}

export function readSkin(ctx) {
  try {
    const own = ownLayerFiles();
    const baseStat = statSync(BASE_FILE);
    const parts = own.map(file => {
      const stat = statSync(file.path);
      return file.name + '@' + stat.mtimeMs + ':' + stat.size;
    });
    const stamp = [baseStat.mtimeMs + ':' + baseStat.size, ...parts].join('|');
    if (stamp !== cache.stamp) {
      const base = readFileSync(BASE_FILE, 'utf8');
      const ownText = own.map(file => readFileSync(file.path, 'utf8')).join('\n');
      cache = {
        stamp,
        text: base + '\n\n/* ===== dsh-cursor-ui component layer (' + own.length + ' files) ===== */\n' + ownText,
      };
    }
    return cache.text;
  } catch (error) {
    ctx.logger?.warn?.('[dsh-cursor-ui] 皮肤文件读取失败：' + (error && error.message));
    return cache.text;
  }
}

/** 当前组件层文件数（诊断用，含子目录）。 */
export function componentCount() {
  return ownLayerFiles().length;
}

/**
 * 样式版本号：所有参与文件的 mtime 取最大值（含子目录）。
 *
 * 必须覆盖组件层的每一个文件 —— 只读旧的单文件会让"改了 css/xx.css 但 rev 不变"，
 * 热替换就永远不会触发（这类 bug 在真机上表现为"改了样式没反应"，很难查）。
 */
export function skinStamp() {
  try {
    let max = statSync(BASE_FILE).mtimeMs;
    for (const file of ownLayerFiles()) {
      const mtime = statSync(file.path).mtimeMs;
      if (mtime > max) max = mtime;
    }
    return Math.floor(max);
  } catch {
    return 0;
  }
}

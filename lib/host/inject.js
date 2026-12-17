/**
 * head 注入的内容构造：首帧样式、宽度写回脚本。
 *
 * 首帧样式用 <style data-dcui-skin> 而不是外部 <link>：
 *   - 页面打开那一刻就是最终样式，不闪；
 *   - 带上 data-dcui-skin 标记，client 的热替换才能找到同一个节点原地换内容，
 *     而不是每改一次就多插一个 <style>。
 */
import { readFileSync } from 'node:fs';
import { STATE_FILE } from './paths.js';
import { WIDTH_KEYS } from './state.js';
import { readSkin } from './skin.js';

/**
 * 把值编码成可以安全放进 <script> 字面量的字符串。
 * 只做 JSON.stringify 不够：值里出现 "</script" 会提前闭合元素，
 * 把后面的注入内容变成页面文本。宿主自己的 boot-theme 也是把 '<' 转成 \u003c。
 */
export function jsString(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

/** head 内联脚本：把存盘的宽度同步写回 localStorage，先于 layout store 构造。 */
export function widthBootstrap(state) {
  const widths = state && state.widths;
  if (!widths || typeof widths !== 'object') return null;
  const payload = {};
  for (const key of WIDTH_KEYS) {
    const value = widths[key];
    if (typeof value !== 'string' || value.length === 0 || value.length > 4096) continue;
    payload[key] = value;
  }
  const keys = Object.keys(payload);
  if (keys.length === 0) return null;
  const body = keys
    .map(key => 'try{localStorage.setItem(' + jsString(key) + ',' + jsString(payload[key]) + ')}catch(e){}')
    .join('');
  return '(function(){' + body + '})()';
}

/** 往注入表里推入本插件的 head 内容。 */
export function buildInjection(table, ctx) {
  const skin = readSkin(ctx);
  if (skin) {
    table.push({ kind: 'html', placement: 'head', html: '<style data-dcui-skin="">' + skin + '</style>' });
  }
  try {
    const state = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
    const boot = widthBootstrap(state);
    if (boot) table.push({ kind: 'script', placement: 'head', text: boot });
  } catch {
    // 还没有落盘状态：不需要写回，交给宿主默认值。
  }
}

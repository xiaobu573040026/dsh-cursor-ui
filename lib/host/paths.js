/**
 * 所有文件路径与常量集中在这里。
 *
 * 为什么要单独一个文件：路径是"改一处就影响全局"的东西，
 * 散在 300 行里最容易出现"某处还在读旧路径"这种只在一个分支上炸的 bug。
 * 集中之后，换布局只改这一个文件。
 */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
/** 包根：本文件在 <pkg>/lib/host/，向上两级。 */
export const PKG_ROOT = resolve(HERE, '..', '..');

/** 组件层目录（根目录 + global/ + conversation/ 分层，按层序与文件名排序拼接）。 */
export const CSS_DIR = join(PKG_ROOT, 'assets', 'css');
/** 组件层的子目录顺序：根目录 css 之后依次读取。 */
export const CSS_LAYERS = ['global', 'conversation'];
/** 旧的单文件组件层，仅作目录缺失时的兜底。 */
export const SKIN_FILE = join(PKG_ROOT, 'assets', 'skin.css');
/** 继承层：原插件 2.61.1 的 702 条宿主覆盖规则。 */
export const BASE_FILE = join(PKG_ROOT, 'assets', 'skin-base.css');

export const STATE_DIR = join(PKG_ROOT, '.state');
export const STATE_FILE = join(STATE_DIR, 'skin.json');
/** 页面侧上报的几何诊断，只给人看，不参与功能。 */
export const DIAG_FILE = join(STATE_DIR, 'diag.json');

export const API = '/dsh-cursor-ui/api';
export const MAX_STATE_BYTES = 64 * 1024;

/** 1x1 透明 GIF：<img> 请求必须拿到图片响应，否则触发 onerror。 */
export const GIF_1X1 = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
);

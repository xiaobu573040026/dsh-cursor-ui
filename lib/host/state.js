/**
 * 设置持久化：读写 .state/skin.json，写入前过白名单。
 *
 * 白名单不是洁癖：旧插件用同一个 localStorage key 与同类落盘，
 * 遗留的 lane / bubbleFs / styleVersion 会在第一次写入时被这里丢掉，
 * 否则新插件会被旧字段污染，出现"面板里改了没反应"这类怪现象。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { STATE_DIR, STATE_FILE } from './paths.js';

/** state 文件允许出现的键。 */
export const STATE_KEYS = new Set(['theme', 'body', 'leading', 'bubble', 'code', 'lane', 'msg', 'codeStyle', 'bubbleStyle', 'font', 'shadow', 'composer', 'status', 'timer', 'fx', 'motion', 'offscreen', 'widths', 'bg', 'ink', 'userBg', 'userInk', 'userFs', 'userFont', 'contrast', 'accent', 'link', 'table', 'title', 'bubbleMax', 'codeWrap', 'selection', 'scrollbar', 'radius', 'quote', 'thead', 'marker', 'emph', 'codeMax', 'hideClock', 'hideStatus', 'customCss', 'fontName', 'letter', 'paraGap', 'indent', 'imgMax', 'tableFs', 'quoteFs', 'focus', 'headingRule', 'density', 'codeHeader', 'codeLh', 'hideThink', 'thinkAuto', 'thinkAutoFold', 'sendState', 'stepAuto', 'turnStats', 'turnRule', 'streamCaret', 'attachStyle', 'toolTint', 'composerPhase', 'clockFmt', 'sidebarScroll', 'groupMemo', 'inlineThink', 'turnTotal', 'clockLabel', 'groupHead', 'inputScroll', 'chevronSpin', 'placeholderFade', 'statPill', 'foldFade', 'codeWrapColor', 'subAgentMark', 'bodyLine', 'scrollHint', 'subcallHint', 'followTint', 'expandHint', 'summaryTint', 'dockSep', 'steeringMark', 'iconAccent', 'processOpen', 'subcallsIndent', 'callRowTint', 'overlayGlow', 'panelTint', 'drawerTint', 'rightTint', 'headerLine', 'dragDim', 'rightCollapse', 'shellBottomLine', 'inspectScope', 'leadingLine', 'overlayDim', 'seatBlur', 'regionTint', 'winbarTint', 'errorTurn', 'sysLineDim', 'headHover', 'animDim', 'scrollHide', 'groupCompact', 'festive', 'scrollMemo', 'actionsReveal', 'hideTool', 'hrStyle', 'listIndent', 'tablePad', 'headingWeight', 'codePad', 'codeInline', 'imgRadius', 'liGap', 'linkHover', 'headingGap', 'codeRadius', 'tableRadius', 'quoteRadius', 'inputRadius', 'codeFont', 'bubblePad', 'scrollbarColor', 'linkColor', 'quoteItalic', 'headingLetter', 'codeInk', 'imgHover', 'quoteInk', 'headingColor', 'tableHover', 'bodyWeight', 'timerFs', 'bubbleGlow', 'imgBorder', 'codeShadow', 'listBullet', 'hrWidth', 'imgWidth', 'quoteBorder', 'linkUnderline', 'hrColor', 'imgShadow', 'cellValign', 'paraIndent', 'olStyle', 'imgAlign', 'quotePad', 'tableBorder', 'headingUpper', 'paraAlign', 'emphColor', 'linkWeight', 'thAlign', 'hrGap', 'headingAlign', 'tableHeadUpper', 'bubbleBorder', 'codeWeight', 'imgOpacity', 'hrThick', 'emphWeight', 'codeBorder', 'markerSize', 'headingItalic', 'markStyle', 'tableTabular', 'tableHeadWeight', 'codeTabSize', 'hrSoft', 'cardGap', 'cardTint', 'cardRadius', 'cardStroke', 'headingGradient', 'bubbleFloat', 'codeShine', 'statusPulse', 'caretBeat', 'msgEnter', 'scrollFade', 'markGlow', 'bubbleTilt', 'caretTheme', 'foldSmooth', 'imageFilter', 'bubbleInset', 'headingUnderline', 'codeLineHover', 'tableStripe', 'codeLang', 'quoteBg', 'linkItalic', 'imgFrame', 'bubbleEdge', 'listDash', 'codeGlow', 'headingMono', 'linkArrow', 'scrollGlow', 'popGlass', 'popPos', 'bubbleNoise', 'clockFs', 'statusPos', 'selBg', 'focusRing', 'kbdStyle', 'detailsStyle', 'errorTint', 'highContrast', 'placeholderTone', 'historyTone']);

/** 需要从宿主持久层取回、再写回 localStorage 的宽度键。 */
export const WIDTH_KEYS = ['dsh.layout.widths', 'dsh.conversation.contentWidth'];

/** 读落盘设置；返回对象或 null。 */
export async function readState() {
  try {
    const parsed = JSON.parse(await readFile(STATE_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** 浅合并写盘：面板设置与原生宽度是两条独立写入路径，谁后到谁覆盖会互抹。 */
export async function mergeState(patch) {
  const previous = (await readState()) ?? {};
  const next = { ...previous, ...patch };
  if (patch && patch.widths && typeof patch.widths === 'object' && !Array.isArray(patch.widths)) {
    next.widths = { ...(previous.widths ?? {}), ...patch.widths };
  }
  const clean = {};
  for (const key of Object.keys(next)) {
    if (STATE_KEYS.has(key)) clean[key] = next[key];
  }
  await mkdir(STATE_DIR, { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify(clean, null, 2), 'utf8');
  return clean;
}

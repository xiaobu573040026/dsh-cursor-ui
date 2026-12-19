// 00-constants -- API endpoint, storage key, defaults, merge whitelist
/** 插件版本，设置面板里显示；与 package.json 同步（verify-docs 会校验）。 */
const VERSION = '9.9.12';
const API = '/dsh-cursor-ui/api/state';
    const LS_KEY = 'dsh-cursor-ui:settings';
    /** 默认设置。字段只增不减，旧文件缺字段时由 merge 补齐。 */
    const DEFAULTS = {
  // 全部指向"会话页面"的样式。插件自身控件（按钮、浮层）的尺寸与配色固定，
  // 不做成设置项 —— 那类开关改完看不出区别，属于凑数。
  theme: 'default',   // 整体模板（cursor/codex/claude/gemini/default）
  body: 'normal',     // 正文字号
  leading: 'normal',  // 行高
  code: 'normal',     // 代码字号
  bubble: 'md',       // 气泡圆角
  lane: 'normal',     // 对话宽度
  msg: 'normal',      // 消息间距
  codeStyle: 'normal',   // 代码块材质
  bubbleStyle: 'normal', // 气泡材质
  font: 'normal',        // 字体族
  shadow: 'normal',      // 浮层阴影强度
  // 会话机制（5.2.0）：只影响会话页，不影响全局皮肤。normal = 跟随模板。
  composer: 'normal',    // 输入框形态（normal/outline/glow）
  status: 'normal',      // 状态指示（normal/dot/bar）
  timer: 'normal',       // 计时样式（normal/mono/pill）
  fx: 'normal',          // 动效强度（normal/rich）
  motion: 'on',          // 动效总开关
  offscreen: false,      // 省渲染（性能，非样式）
  // 5.9.0 字体与配色：会话页当网页设计（背景 / 文字色 / 用户气泡）
  bg: 'normal',          // 会话背景（normal / paper / slate）
  ink: 'normal',         // 正文文字色（normal / ink / soft）
  userBg: 'normal',      // 用户消息气泡背景（normal / tint / solid）
  userInk: 'normal',     // 用户消息文字色（normal / ink / light）
  userFs: 'normal',      // 用户消息字号（normal / sm / lg）
  userFont: 'normal',    // 用户消息字体（normal / serif / mono）
  contrast: 'normal',    // 文字对比度（normal / crisp）
  // 5.12.0 细节与美化
  accent: 'normal',      // 强调色（normal / violet / green / amber / rose）
  link: 'normal',        // 链接样式（normal / plain / bold）
  table: 'normal',       // 表格样式（normal / grid / plain）
  title: 'normal',       // 标题字号（normal / sm / lg）
  bubbleMax: 'normal',   // 气泡最大宽度（normal / narrow / wide）
  codeWrap: 'off',       // 代码换行（off / on）
  selection: 'normal',   // 选区色（normal / accent）
  scrollbar: 'normal',   // 滚动条宽度（normal / thin）
  // 5.13.0 排版细节
  radius: 'normal',      // 全局圆角缩放（normal / sm / lg / xl）
  quote: 'normal',       // 引用块样式（normal / plain / bar / filled）
  thead: 'normal',       // 表头样式（normal / tinted / bold）
  marker: 'normal',      // 列表标记（normal / circle / arrow）
  emph: 'normal',        // 粗体样式（normal / highlight / underline）
  codeMax: 'normal',     // 代码块最大高度（normal / 420 / 640）
  hideClock: 'off',      // 隐藏计时徽标（off / on）
  hideStatus: 'off',     // 隐藏运行状态条（off / on）
  // 5.14.0 高级
  customCss: '',          // 自定义 CSS（字符串，注入 <style data-dcui-custom-css>）
  fontName: '',            // 自定义字体名（非空时优先于 font 档，写 --dcui-font-custom）
  // 5.16.0 文字微调
  letter: 'normal',       // 字间距（normal / tight / wide）
  paraGap: 'normal',      // 段落间距（normal / tight / loose）
  indent: 'off',          // 首行缩进（off / on）
  // 5.17.0 元素微调
  imgMax: 'normal',       // 图片最大高度（normal / 360 / 240 / none）
  tableFs: 'normal',      // 表格字号（normal / sm / lg）
  quoteFs: 'normal',      // 引用块字号（normal / sm / lg）
  focus: 'normal',        // 焦点环颜色（normal / accent）
  headingRule: 'off',     // 标题下分隔线（off / on）
  // 5.18.0 机制密度
  density: 'normal',      // 思考/工具行显示密度（normal / compact / loose）
  codeHeader: 'show',     // 代码块头部（show / hide）
  codeLh: 'normal',        // 代码行高（normal / tight / loose）
  // 5.21.0 显示控制
  hideThink: 'off',        // 隐藏思考块（off / on）
  thinkAuto: 'on',         // 思考流自动展示（off / on）— 7.20.0
  thinkAutoFold: 'on',     // 思考完成后自动折叠（off / on）— 7.21.0
  sendState: 'on',         // 发送中/待处理状态提示（off / on）— 7.23.0
  actionsReveal: 'hover',  // 动作行显示（hover / always）— 7.25.0
  stepAuto: 'off',         // 过程组自动展开（off / on）— 7.26.0
  turnStats: 'off',        // 本轮统计显示（off / on）— 7.27.0
  composerPhase: 'off',    // 输入阶段提示（off / on）— 7.34.0
  clockFmt: 'en',          // 计时格式（en / zh）— 7.35.0
  sidebarScroll: 'normal', // 侧栏滚动条（normal / hidden）— 7.36.0
  groupMemo: 'off',        // 过程组折叠记忆（off / on）— 7.37.0
  inlineThink: 'normal',   // 行内过程块竖线（normal / line）— 7.38.0
  turnTotal: 'on',         // 轮次总用时（on / off）— 7.39.0
  clockLabel: 'normal',    // 消息时间标签（normal / hide）— 7.40.0
  groupHead: 'off',        // 过程组头底色（off / on）— 7.42.0
  inputScroll: 'normal',   // 输入框滚动条（normal / hidden）— 7.43.0
  chevronSpin: 'off',      // 过程组箭头旋转（off / on）— 7.44.0
  placeholderFade: 'on',   // 占位文字淡化（on / off）— 7.45.0
  statPill: 'normal',      // 状态胶囊（normal / muted / accent）— 7.46.0
  foldFade: 'on',          // 折叠淡出（on / off）— 7.47.0
  codeWrapColor: 'normal', // 代码换行标记（normal / muted）— 7.48.0
  subAgentMark: 'off',     // 子代理计数高亮（off / on）— 7.49.0
  bodyLine: 'off',         // 过程组体左线（off / on）— 7.50.0
  scrollHint: 'off',       // 组体滚动渐隐（off / on）— 7.51.0
  subcallHint: 'off',      // 子调用省略提示（off / on）— 7.52.0
  followTint: 'off',       // 贴底跟随指示（off / on）— 7.53.0
  expandHint: 'off',       // 可展开节点提示（off / on）— 7.53.0
  summaryTint: 'off',      // 思考摘要标识（off / on）— 7.54.0
  dockSep: 'off',          // dock 分隔线（off / on）— 7.54.0
  steeringMark: 'off',     // 插话批次标记（off / on）— 7.55.0
  iconAccent: 'off',       // 组头图标强调（off / on）— 7.55.0
  processOpen: 'off',      // 过程按钮展开态（off / on）— 7.56.0
  subcallsIndent: 'off',   // 子调用缩进（off / on）— 7.56.0
  callRowTint: 'off',      // 子调用行反馈（off / on）— 7.57.0
  overlayGlow: 'off',      // 输入浮层投影（off / on）— 7.57.0
  panelTint: 'off',        // 非会话面板标记（off / on）— 7.58.0
  drawerTint: 'off',       // 侧栏抽屉边线（off / on）— 7.58.0
  rightTint: 'off',        // 右栏全屏边线（off / on）— 7.59.0
  headerLine: 'off',       // 顶栏分隔线（off / on）— 7.59.0
  dragDim: 'off',          // 拖分栏淡化（off / on）— 7.60.0
  rightCollapse: 'off',    // 右栏收起边线（off / on）— 7.60.0
  shellBottomLine: 'off',  // 全局底栏线（off / on）— 7.61.0
  inspectScope: 'off',     // 可检视块反馈（off / on）— 7.61.0
  leadingLine: 'off',      // 前导座边线（off / on）— 7.62.0
  overlayDim: 'off',       // 覆盖层压暗（off / on）— 7.62.0
  seatBlur: 'off',         // 输入座毛玻璃（off / on）— 7.63.0
  regionTint: 'off',       // 会话区淡染（off / on）— 7.63.0
  winbarTint: 'off',       // 标题栏主题色（off / on）— 7.64.0
  errorTurn: 'off',        // 错误轮次标记（off / on）— 7.65.0
  festive: 'auto',         // 节日彩蛋（auto / off）— 7.73.0
  sysLineDim: 'off',       // 系统流项淡化（off / on）— 7.65.0
  scrollMemo: 'off',       // 面板滚动记忆（off / on）— 7.75.0
  headHover: 'off',        // 折叠头反馈（off / on）— 7.66.0
  animDim: 'off',          // 动画态淡化（off / on）— 7.66.0
  groupCompact: 'off',     // 过程组紧凑（off / on）— 7.67.0
  turnRule: 'off',         // 轮次分隔线（off / dashed）— 7.28.0
  streamCaret: 'off',      // 流式光标（off / on）— 7.29.0
  attachStyle: 'normal',   // 附件卡片（normal / card）— 7.30.0
  toolTint: 'off',         // 工具类型着色（off / on）— 7.31.0
  hideTool: 'off',         // 隐藏工具调用块（off / on）
  hrStyle: 'normal',  // 5.22.0 块级微调
  listIndent: 'normal',   // 列表缩进（normal / tight / loose）
  tablePad: 'normal',     // 表格内边距（normal / tight / loose）
  headingWeight: 'normal',// 标题字重（normal / light / bold）
  codePad: 'normal',      // 代码块内边距（normal / tight / loose）
  codeInline: 'normal',  // 5.25.0 元素细节
  imgRadius: 'normal',    // 图片圆角（normal / sm / lg / none）
  liGap: 'normal',        // 列表项间距（normal / tight / loose）
  linkHover: 'normal',    // 链接悬停（normal / none / bold）
  headingGap: 'normal',   // 标题上间距（normal / tight / loose）
  codeRadius: 'normal',  // 5.26.0 圆角细分 + 代码字体
  tableRadius: 'normal',  // 表格圆角（normal / sm / lg）
  quoteRadius: 'normal',  // 引用块圆角（normal / sm / lg）
  inputRadius: 'normal',  // 输入框圆角（normal / sm / lg）
  codeFont: 'normal',     // 代码字体（normal / serif / sans）
  bubblePad: 'normal',  // 5.27.0 颜色与间距细节
  scrollbarColor: 'normal', // 滚动条颜色（normal / accent / muted）
  linkColor: 'normal',    // 链接颜色（normal / ink / muted）
  quoteItalic: 'off',     // 引用斜体（off / on）
  headingLetter: 'normal',// 标题字间距（normal / tight / wide）
  codeInk: 'normal',  // 5.28.0 颜色细节
  imgHover: 'off',        // 图片悬停缩放（off / on）
  quoteInk: 'normal',     // 引用文字色（normal / accent / muted）
  headingColor: 'normal', // 标题颜色（normal / accent / muted）
  tableHover: 'off',      // 表格行悬停高亮（off / on）
  bodyWeight: 'normal',  // 5.29.0 字重与阴影
  timerFs: 'normal',      // 计时字号（normal / sm / lg）
  bubbleGlow: 'off',      // 气泡外发光（off / on）
  imgBorder: 'off',       // 图片描边（off / on）
  codeShadow: 'off',      // 代码块阴影（off / on）
  listBullet: 'normal',  // 5.30.0 细节补充
  hrWidth: 'normal',      // 分隔线宽度（normal / short / full）
  imgWidth: 'normal',     // 图片最大宽度（normal / 80 / 60）
  quoteBorder: 'normal',  // 引用左边框宽度（normal / thin / thick）
  linkUnderline: 'normal',// 链接下划线粗细（normal / thin / thick）
  hrColor: 'normal',  // 5.33.0 排版补充
  imgShadow: 'off',       // 图片阴影（off / on）
  cellValign: 'normal',   // 表格单元格垂直对齐（normal / top / middle）
  paraIndent: 'off',      // 段落首行缩进（off / on）
  olStyle: 'normal',      // 有序列表编号样式（normal / roman / alpha）
  imgAlign: 'normal',  // 5.35.0 排版补充 2
  quotePad: 'normal',     // 引用块内边距（normal / compact / roomy）
  tableBorder: 'normal',  // 表格边框颜色（normal / accent / muted）
  headingUpper: 'off',    // 标题大写（off / on）
  headingGradient: 'off',  // 5.40.0 好玩设定（纯客户端投影，无需重启）
  bubbleFloat: 'off',      // 气泡悬停上浮（off / on）
  codeShine: 'off',        // 代码块扫描高光（off / on）
  statusPulse: 'off',      // 状态点呼吸灯（off / on）
  caretBeat: 'off',  // 5.41.0 好玩设定 2（纯 CSS）
  msgEnter: 'off',         // 消息入场动画（off / on）
  scrollFade: 'off',      // 滚动条渐隐（off / on）
  markGlow: 'off',         // 选中文本发光（off / on）
  bubbleTilt: 'off',      // 气泡微倾（off / on）
  caretTheme: 'normal',  // 5.42.0 成熟机制（纯 CSS）
  foldSmooth: 'off',      // 折叠行平滑动画（off / on）
  imageFilter: 'normal',  // 5.45.0 视觉维度（纯 CSS）
  bubbleInset: 'off',     // 气泡内阴影（off / on）
  headingUnderline: 'off',// 标题下划线（off / on）
  codeLineHover: 'off',   // 代码行悬停高亮（off / on）
  tableStripe: 'off',      // 表格斑马纹（off / on）
  codeLang: 'off',  // 5.46.0 视觉维度 3
  quoteBg: 'off',         // 引用块背景底色（off / on）
  linkItalic: 'off',      // 链接斜体（off / on）
  imgFrame: 'off',        // 图片相框边框（off / on）
  bubbleEdge: 'off',       // 气泡边缘高光（off / on）
  listDash: 'off',  // 5.49.0 视觉维度 4
  codeGlow: 'off',        // 代码块外发光（off / on）
  headingMono: 'off',     // 标题等宽字体（off / on）
  linkArrow: 'off',       // 链接箭头（off / on）
  scrollGlow: 'off',       // 滚动条发光（off / on）
  popGlass: 'solid',  // 5.51.0 面板机制
  popPos: 'auto',          // 面板停靠位（auto / left / right）
  bubbleNoise: 'off',  // 5.55.0 视觉维度 5
  clockFs: 'normal',      // 计时字号（normal / sm / lg）
  statusPos: 'auto',      // 状态点位置（auto / top / inline）
  selBg: 'off',           // 选中背景高亮（off / on）
  focusRing: 'off',        // 焦点环强化（off / on）
  kbdStyle: 'normal',     // 5.56 键盘按键样式（normal / keycap）
  detailsStyle: 'off',    // 5.56 折叠块样式（off / on）
  errorTint: 'off',        // 5.56 错误态着色（off / on）
  highContrast: 'off',     // 5.58 高对比度模式（off / on / system）
  placeholderTone: 'normal',  // 5.60.0 真实宿主钩子
  historyTone: 'normal',   // 历史消息底色（normal / faint）
  paraAlign: 'normal',    // 段落对齐（normal / justify）
  emphColor: 'normal',  // 5.36.0 排版补充 3
  linkWeight: 'normal',   // 链接字重（normal / medium / semibold）
  thAlign: 'normal',      // 表头居中（normal / center）
  hrGap: 'normal',        // 分隔线间距（normal / tight / loose）
  headingAlign: 'normal', // 标题居中（normal / center）
  tableHeadUpper: 'off',  // 5.37.0 细节补充 2
  bubbleBorder: 'off',    // 气泡描边（off / on）
  codeWeight: 'normal',   // 代码字重（normal / medium）
  imgOpacity: 'normal',   // 图片不透明度（normal / dim）
  hrThick: 'off',         // 分隔线加粗（off / on）
  emphWeight: 'normal',  // 5.38.0 细节补充 3
  codeBorder: 'off',      // 代码块描边（off / on）
  markerSize: 'normal',   // 列表标记字号（normal / sm / lg）
  headingItalic: 'off',   // 标题斜体（off / on）
  markStyle: 'normal',    // 高亮文字样式（normal / accent / none）
  tableTabular: 'off',  // 5.39.0 细节补充 4
  tableHeadWeight: 'normal', // 表头字重（normal / bold）
  codeTabSize: 'normal',  // 代码 tab 宽度（normal / 4 / 8）
  hrSoft: 'off',          // 分隔线变淡（off / on）
  cardGap: 'normal',      // 卡片外框与内框的白色间距（normal / tight / loose）
  cardTint: 'normal',     // 卡片内层底色对比度（normal / soft / strong）
  cardRadius: 'normal',   // 卡片圆角缩放（normal / sm / lg）
  cardStroke: 'normal',   // 卡片描边强度（normal / soft / strong）
};
    function merge(base, patch) {
      // 白名单式：只接受 base 已有的键。旧插件同 key 的 lane/bubbleFs/styleVersion 不会带进新 state。
      const out = {}; for (const key of Object.keys(base)) out[key] = base[key];
      if (patch && typeof patch === 'object' && !Array.isArray(patch)) {
        for (const key of Object.keys(base)) {
          if (patch[key] !== undefined && patch[key] !== null) out[key] = patch[key];
        }
      }
      return out;
    }
    /** 宿主原生宽度键：拖拽结束后由 layout store 写进 localStorage。 */
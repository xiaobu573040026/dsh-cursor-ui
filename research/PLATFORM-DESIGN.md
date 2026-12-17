# 四平台会话界面设计语言

> 对象：Cursor 3.x、OpenAI Codex（CLI + ChatGPT desktop 的 Codex 视图）、Claude Code（CLI + Claude Desktop）、Gemini（CLI + Gemini app）。
> 目的：为 `dsh-cursor-ui` 的四个模板（cursor / codex / claude / gemini）提供可追溯的设计依据与可直接落地的 token。
> 调研日期：2026-12-14。写权限仅限本文件 `research/PLATFORM-DESIGN.md`。
> 证据标签：`[实测]` = 有源码 / 构建产物 / PTY 抓帧 / 官方截图数据；`[资料]` = 官方文档、博客、媒体或第三方拆解；`[推断]` = 由前两类事实推出的设计建议，**不是平台事实**。

## 方法

1. **五个表面**：任何会话 UI 都拆成 transcript / reasoning / tool / status / composer 五个表面，再套十个维度：消息布局、排版、代码块、思考块、工具调用、状态与计时、输入框、动效、配色与表面、签名元素。
2. **CLI 与 App 互补**：CLI 给“语法”（glyph、状态文案、计时、动效节奏），App 给“材质”（圆角、字号、表面、输入框）。模板要的是 GUI，所以 App 数据权重更高；CLI 只用来补状态表达与签名装饰。
3. **证据优先级**：可执行源码 / 构建产物 > 官方文档 > 第三方实测拆解 > 媒体描述 > 推断。每个平台末尾写“证据缺口”，不把推断伪装成事实。
4. **版本锚点**（时间敏感，值会漂移）：
   - **Cursor**：3.31.15 源码级拆解（OpenAgents）+ Cursor 3.0 / 3.1 changelog。官网 2026-12 已显示 “Cursor is now Grok Build”，文档路径改为 `/build/...`；本文按 Cursor 2.0 / 3.x 品牌期文档整理，引用 URL 仍可访问。
   - **Codex**：CLI 0.146.0（2026-08 PTY 抓帧 + 源码）；Codex app / ChatGPT desktop 26.x（2026-07 第三方 UX 研究 + 官方设置文档）。
   - **Claude**：Claude Code CLI 2.1.245（2026-08 二进制 + PTY 抓帧）；Claude Desktop 4.4212.0（2026-11 社区 ASAR 分析）；Claude Code desktop 2026-04 改版。
   - **Gemini**：CLI 0.57.0（2026-08）；Gemini app Neural Expressive（2026-05 I/O 起）+ Gemini iOS 实测规范（2026-11）。
5. **限制**：本轮没有逐台安装四个客户端做像素级实测；“实测”来自公开的源码级拆解与抓帧（tui-patterns、OpenAgents、openclaudeui、brands.md 等），版本与复现线索见《证据与来源》。落地前用 DSH 实际 DOM / 主题 token 复核。
6. **写作约定**：各平台的“它是什么”只写平台事实；DSH 怎么用集中放在《对 DSH 的落地建议》。

---

## 逐平台

### Cursor

**一句话气质**：VS Code 的编辑器官腔 + 一个蓝色主色；对话是“agent 线程”，不是聊天气泡墙。 `[资料]`

#### 1. 消息布局

- Agents Window 的结构是「左侧仓库→agent 列表 / 中间一条 agent 线程 / 需要时右侧开文件或浏览器」，不是经典 Chat 侧栏。`[资料]`（[Cursor Docs: Agents Window](https://cursor.com/docs/agent/agents-window)）
- 线程里 **用户消息 = 气泡，助手回复 = 无底色 markdown**；用户气泡 8px 圆角、#1d1d1d 填充、1px #383838 描边、12×16 内距。`[资料]`（[design-md-hub · Cursor](https://github.com/dhananjay6561/design-md-hub/blob/main/brands/cursor/DESIGN.md)）
- 气泡最大宽度 `min(640px, 100%)`；对话 / 输入列最大宽度 840px。`[实测]`（Cursor 3.31.15 构建产物中的 `--conversation-bubble-max-width` / `--composer-max-width`）
- 会话正文 15px / 24px（Glass 线程）；经典 Composer 文本 14px / 22px；列表与菜单 12–13px。`[实测]`
- 消息级操作不常驻：复制要打开 `…` 菜单；论坛里“加一个独立 Copy 按钮”的请求长期存在。`[资料]`（[Cursor 论坛 #161421](https://forum.cursor.com/t/add-a-dedicated-copy-button-to-chat-messages/161421)）
- 时间不是每条消息的固定字段；最显眼的是 “Thought for Xs / Worked for Xs” 这类**耗时**。`[资料]`（[Cursor 论坛 171250](https://forum.cursor.com/t/how-do-i-view-thoughts-in-expanded-mode/171250)）

#### 2. 排版

- UI 字体 = `--vscode-font-family`（系统栈：-apple-system / Segoe UI / sans-serif）；代码 = `--monaco-monospace-font`（ui-monospace / SF Mono / Menlo / Consolas）。`[实测]`
- 字号阶梯：10 / 11 / 12 / 13 / 14 / 15 / 17 / 20 / 22px，对应行高 12 / 14 / 16 / 18 / 22 / 24 / 21 / 22 / 26px；15px 这一档字距 -0.24px（Glass）。`[实测]`
- 字重：正文 400，标签 500；标题靠字号与字重，不靠颜色。`[资料]`
- 应用内**没有衬线**；Cursor Gothic 只用于营销站，不进编辑器 / 会话。`[资料]`（design-md-hub）
- 应用内代码字体是系统等宽；“Berkeley Mono” 是品牌文档口径，不能当成 app 默认。`[实测/资料]` 冲突，按实测。
- 数字用 tabular-nums（token 计数、diff 统计、时长、时间戳）。`[实测]`

#### 3. 代码块

- 会话内代码块：#141414 底、1px #383838 边框、4px 圆角、等宽。`[资料]`（design-md-hub）
- 行内 diff 是 Cursor 最强识别点：插入行 #14C16F24、删除行 #FE324138，字符级 #00B06838 / #FE324157；左侧行号槽；diff 统计 +N −M 用绿 / 红。`[实测]`
- 代码块复制入口存在（论坛有“复制代码块失败”的 bug 报告）；“Apply” 按钮在 2026 年已被移除（论坛提问）。`[资料]`（[Cursor 论坛 162504](https://forum.cursor.com/t/cursor-chat-apply-code-change-button-disappeared/162504)、[118343](https://forum.cursor.com/t/cant-copy-text-from-a-chat-code-block/118343)）
- 行号只在 diff / 审查视图出现；普通代码块默认不显示行号。`[推断]`
- 长代码块横向滚动，不换行。`[推断]`

#### 4. 思考 / 推理块

- 运行中：`Thinking` 行；点击在当前线程内展开并**边流边显示**。`[资料]`（Cursor 论坛 171250，官方员工答复）
- 一个 step 结束后自动折叠成 `Thought for Xs` 一行；再点展开。`[资料]`
- 没有“默认常开”设置（截至 2026-09）。`[资料]`
- 工具调用密度：Agents Window → Settings → Appearance → Agent Conversations → **Tool Call Density = Detailed** 时，编辑 / 终端命令内联显示，而不是收进 `Worked for…` 组。`[资料]`
- 动效：流式展开 + 高度折叠，无 shimmer 证据。`[推断]` 建议 180–200ms 的 grid / height 展开，不做循环高亮。

#### 5. 工具调用块

- 行式结构，不是卡片：`Thought 2s` / `Read src/audit/export.ts` / `Editing src/audit/export.ts`（Cursor 文档里的真实示例）。`[资料]`
- 同类动作可聚合为 `Worked for…` 组；展开后是上述行。`[资料]`
- 状态色：运行蓝、成功绿、失败红、需输入橙点（Agents 列表）。`[资料]`（[Cursor 论坛 175784](https://forum.cursor.com/t/agents-list-keeps-the-orange-needs-input-dot-after-the-chat-has-finished/175784)、[174392](https://forum.cursor.com/t/agent-window-working-button-panel-cannot-be-cleared/174392)）
- 编辑结果用 diff 行（绿 / 红）展示，统计 +N −M。`[实测]`
- 审批 / 权限走 DSH 宿主自己的机制；Cursor 侧不是本文重点。`[推断]`

#### 6. 状态与计时

- `Thought for Xs`、`Worked for Xs`、`Thought 2s` —— 秒级计时是状态的一部分。`[资料]`
- Agents 列表里：运行中的 agent 有单独的 working 标记；需要人处理时是实心橙点；完成后橙点应消失（论坛 bug 即“完成后橙点不消失”）。`[资料]`
- `Working` pill 浮在输入框上方，可展开 working agents 面板。`[资料]`（Cursor 论坛 174392）
- 计时 / 统计使用 tabular-nums。`[实测]`
- 用色：busy=蓝，done=绿，warn=橙 / 琥珀，error=红；idle=低对比灰。`[资料/推断]`

#### 7. 输入框

- 形状：**大圆角矩形**，20px 圆角（`--prompt-input-border-radius`）；最小高 36px、最大高 200px；列宽上限 840px。`[实测]`
- 2.x 的占位符：“Plan, search, build anything.”；浅灰底、无明显重边框。`[资料]`（[theuiindex 记录](https://theuiindex.com/elements/1ce5ed35-6424-4675-949c-14dcdff1c570/agent-prompt-composer-with-agent-and-model-picker-cursor)）
- 控件：模型选择器在输入框**上方**；上下文用量环贴在输入框旁；麦克风；模式选择；发送按钮（有内容时蓝色）。`[资料]`（[Cursor Docs: Prompting](https://cursor.com/docs/agent/prompting)）
- 2.0 起文件 / 目录在输入框里显示为 **inline pill**，不再是一长串 @ 文本。`[资料]`（[Cursor 2.0 changelog](https://cursor.com/changelog/2-0)）
- Enter 发送，Shift+Enter 换行（3.0 修过 Shift+Enter 的 bug）。`[资料]`（[Cursor 3.0 changelog](https://cursor.com/changelog/3-0)）
- 旧版经典 Chat 面板的输入框更小：6px 圆角、#1d1d1d 底、#383838 边。`[资料]` —— 说明“圆角 20px”是 Agents Window 口径，不要和旧 Chat 混用。

#### 8. 动效

- 切换 agent tab 时**抑制一帧 transition**（`--glass-panel-ms: 0ms`），防止布局回弹。`[实测]`
- 应用 UI 原则：不做布局动画；微动效只允许在会话流与 diff 应用处。`[资料]`
- 没有公开的动效 token；从 120Hz 与抑制策略看，时长应短（≤200ms）。`[推断]`
- 建议：hover 90ms、展开 / 折叠 140–200ms、ease 用 `cubic-bezier(.2,.8,.2,1)`（DSH 现有值即可）。`[推断]`

#### 9. 配色与表面

- Cursor Dark（Cursor 自有主题）：chrome / sidebar #141414，editor #191919，elevated #1F1F1F；ink #F5F5F5；secondary #F5F5F5BD、muted #F5F5F599、placeholder #F5F5F55C；边框 #F5F5F514（hairline）/ 1F / 33。`[实测]`
- 强调：#1372DA（button）、#288AFC（hover / focus）、#71AEFF（accent text dark）。`[实测]`
- 语义：success/add #41CB7E，warn/modified #F69F16，danger/removed #FF6161；diff 见上。`[实测]`
- Light：chrome #FCFCFC、editor #FFFFFF、ink #1C1C1C、button #1680F3。`[实测]`
- 表面层级按 OKLCH 0.173→0.239 四档（sidebar→chrome→pane→elevated），不是靠阴影。`[实测]`
- 95%+ 无彩色，只有一个蓝主色；不用渐变 / 发光。`[资料]`
- 注意：现有 DSH 模板 accent 是 #3794FF（旧 VS Code Dark+ 的 textLink 蓝），不是 Cursor Dark 的 #1372DA。保留 #3794FF 也可以，但“更像 Cursor”应取 #1372DA。`[资料/推断]`（[VS Code dark_modern.json](https://github.com/microsoft/vscode/blob/main/extensions/theme-defaults/themes/dark_modern.json)）

#### 10. 签名元素

1. `Thought for Xs` 折叠行 + `Worked for…` 分组（agent 工作的“呼吸”）。
2. 20px 大圆角 composer + 上方模型选择器 + 旁边上下文环 + inline 文件 pill。
3. Cursor Dark 的 #141414 / #191919 / #1372DA 单蓝体系与行内 diff 绿红色条。
4. Agent 侧栏里的 working / needs-input 状态点。

**证据缺口**：Cursor 应用内 `Thinking` 的具体文案、shimmer、复制按钮形态；官方无公开设计规范；主要靠第三方源码拆解与论坛官方答复。

### Codex

**一句话气质**：终端的克制 + OpenAI 的排版；“终端拥有历史”，对话是文档，不是卡片流。 `[实测/资料]`

#### 1. 消息布局

- CLI：混合模式——历史写进终端 native scrollback（可选中、可复制、可滚动）；底部只有一个 bottom-aligned 的 ratatui viewport（状态行 + 输入 + footer）。`[实测]`（[tui-patterns · Codex CLI](https://github.com/LukasParke/tui-patterns/blob/main/codex-cli/index.md)）
- CLI：用户消息 `›` 前缀；助手 markdown 直接流式输出；exec / diff 是带 `•` 的 history cell；子行 `└`；没有气泡。`[实测]`
- App：三栏——左 sidebar（Projects→threads）、中间线程、右 workbench（Files / Side chat / Review / Terminal / Browser 五个 tab）。`[资料]`（[Codex app UX 研究](https://github.com/open-mercato/cezar/blob/main/.ai/analysis/cockpit-ui-redesign/agent-desktop-apps-ux.md)）
- App：活动是**聚合可折叠组**：`Edited 3 files, explored 2 files, 2 searches` / `Ran 2 commands` / `Worked for…`；点开才看细节。`[资料]`（[issue #19891](https://github.com/openai/codex/issues/19891)、[issue #23868](https://github.com/openai/codex/issues/23868)）
- 用户消息气泡：App 与 ChatGPT 同源，用户短气泡右对齐、助手无气泡；官方 UX 研究未明说，标 `[推断]`。
- 时间 / 操作：CLI 无时间戳；耗时在 exec 行 `• 2.3s` 与状态行；App 的操作按钮在回复下方（推断）。

#### 2. 排版

- CLI：终端等宽；层级只靠 bold / default / dim，斜体只给审批 “Reason:”。`[实测]`（[styles.md](https://github.com/openai/codex/blob/main/codex-rs/tui/styles.md)）
- App：OpenAI Sans / Söhne（Inter 兜底），**产品 UI 全无衬线**；衬线（Signifier）只做营销与开屏。`[资料]`
- 字重 400 正文 / 500 导航标签 / 600 强调；代码、命令、路径、分支、diff 统计用等宽。`[资料]`
- 字号：CLI 由终端决定；App 正文约 14–15px、行高约 1.5（UX 研究未给精确值）。`[推断]`
- 表格：`•` 行与 `└` 子行用两个空格缩进；深色下 `dim` 就是“次要信息”的唯一手段。`[实测]`

#### 3. 代码块

- CLI：无框；代码块缩进 2，syntect 高亮（主题 `/theme`，默认 catppuccin-mocha / latte）。`[实测]`
- CLI diff：`• Edited path (+N -M)` 头；行号右对齐；`+` / `-` 列；hunk 间 `⋮`；整行背景（dark add #213A2B / delete #4A221D；light #dafbe1 / #ffebe9）；diff 内也做语法高亮，删除行压暗。`[实测]`
- App：Shiki 高亮；文件路径是可点的等宽链接；Review pane 有文件树、per-file diff、+/− 统计、行内评论、分 hunk 暂存 / 还原。`[资料]`
- 复制：CLI 用 Ctrl+O / `/copy`；`/raw` 重新输出无装饰 scrollback 供终端原生选择。`[实测]`
- 代码块头部：CLI 无；App 未确认，推断有复制按钮。`[推断]`

#### 4. 思考 / 推理块

- App：`Thinking` 是**瞬态状态行**，带流式 reasoning summary；线程里默认折叠。`[资料]`
- App：每个 reasoning 块在 item 完成时折叠（[issue #46360](https://github.com/openai/codex/issues/46360)）；移动端默认展开、桌面默认折叠（[issue #23250](https://github.com/openai/codex/issues/23250)）；Windows 上曾出现展开按钮缺失（[issue #60747](https://github.com/openai/codex/issues/60747)）。`[资料]`
- CLI：没有独立思考卡；`Working` 状态行 + 可选 3 行 detail 就是“正在想”的全部表达。`[实测]`
- 动效：`Working` 头是 shimmer（2.0s 扫带，32ms 重排），不是 spinner 堆叠。`[实测]`
- 建议：DSH 的思考块用“单行状态 + 可展开正文”，不要用大卡片。`[推断]`

#### 5. 工具调用块

- CLI：`• Ran cargo test` + `└ test result: ok…`（输出 5 行预览）；`• Edited src/main.rs (+12 -4)` + diff；`• Explored` + `└ Search … / Read …`。`[实测]`
- CLI：Search / Read / List / Run 标签是青色；exit 状态 `✓` / `✗ (code)`；耗时 `• 2.3s` 为 dim。`[实测]`
- App：`Ran` 命令显示为等宽 chip / 行，输出折叠可展开；MCP 工具调用有专门渲染；审批是底部 pane 的编号选择列表。`[资料]`
- 审批：`› 1. Yes, proceed (y)` / `2. Yes, and don't ask again for commands that start with … (p)` / `3. No, and tell Codex what to do differently (esc)`。`[实测]`
- 状态：绿=成功、红=失败、青=用户 / 选择 / 状态、洋红=Codex / Plan / YOLO。`[实测]`

#### 6. 状态与计时

- CLI 状态行固定在输入框上方一行：`• Working (34s • esc to interrupt)`；头部 shimmer；最多 3 行 `└` 细节；**没有全局进度条**（源码注释明确说为了避免底部 pane 的纵向抖动）。`[实测]`
- 时间格式：`0s` → `1m 00s` → `1h 00m 00s`。`[实测]`
- footer：`? for shortcuts` / `tab to queue message` / `100% context left`；宽度不够时逐项丢弃。`[实测]`
- App：流式状态 “Thinking / Exploring files / Running a command”；输入需要人时发系统通知；上下文剩余 % 在 footer。`[资料]`
- 颜色：cyan 主交互，绿成功，红失败，洋红 Codex / Plan / YOLO，黄色只在已知深色底时作 attention。`[实测]`

#### 7. 输入框

- CLI：**没有边框**——一条全宽 background-tint 带（深色向白混 12%，浅色向黑混 4%）；`›` 提示符在 2 列 gutter 里；占位符 “Ask Codex to do anything”。`[实测]`
- CLI：`@` 文件、`/` 命令、`!` shell；Tab 排队、Enter 中途注入当前 turn；粘贴 >1000 字变占位符。`[实测]`
- App：ProseMirror 富文本、底部 dock；模型 + reasoning effort 合并成一个标签（如 `gpt-5.3-codex Medium`）；权限选择器（Full access / Ask before edits / Read only）；回形针、麦克风、统一 `@` 菜单、`/` 命令、worktree 选择器。`[资料]`
- App 首页 = 居中的全宽 composer，项目 / 权限 / 模型都在里面选。`[资料]`
- 每轮结束后焦点回到 composer（UX 研究把它当作预期行为）。`[资料]`
- footer 的 `Plan mode` 用洋红。`[实测]`

#### 8. 动效

- CLI shimmer：2.0s 周期，余弦衰减、半宽 5 字符、前后 10 字符 padding；每 32ms 重排；非 truecolor 退化为 dim / normal / bold 三档。`[实测]`（[shimmer.rs](https://github.com/openai/codex/blob/main/codex-rs/tui/src/shimmer.rs)）
- 活动 bullet：truecolor 时 shimmer 的 `•`；否则 `•`⇄`◦` 600ms 闪烁。`[实测]`
- 欢迎动画：36 帧 × 80ms（约 2.9s 循环）；effort “ignition” 900–1600ms；reduced motion 全部静态化。`[实测]`
- App：Framer Motion；启动 loading shimmer、流式文本、活动进度、diff 统计数字滚动、活动组 / diff 展开折叠、lightbox、hover 效果。`[资料]`
- 建议 DSH：保留 90 / 140 / 200ms；`Working` 用 2.0s shimmer；不要给每个工具行加独立 spinner。`[推断]`

#### 9. 配色与表面

- CLI：terminal-adaptive ANSI-first；默认 fg 主文字，dim 次文字，**cyan** 用于用户输入 / 选择 / 状态；绿 success/add，红 error/delete，洋红 Codex；blue / yellow / black / white / 自定义 RGB 被 style guide 禁用（黄色只在 attention 例外）。`[实测]`
- CLI 表面：用户消息 / plan 带 = 背景向白混 12%（深）或向黑混 4%（浅）；表格线 = fg 向 bg 混 20%。`[实测]`
- CLI 降级：truecolor → 256（CIE76 Lab 最近色）→ 16 色（只用前景绿 / 红，不铺底）。`[实测]`
- App：中性表面 + 用户可改 accent / background / ink；内置 One / Catppuccin / Monokai / Solarized / Matrix 与 Linear / Notion / OpenClaw 合作主题；独立 UI / 代码字体；diffAdded / diffRemoved 语义色。`[资料]`（[Codex 主题拆解](https://codex.danielvaughan.com/2026/03/30/codex-app-theming-customisation)）
- 现有模板 accent #10A37F 是 OpenAI 品牌绿，不是 Codex CLI 的 cyan；GUI 用品牌绿可以，要“CLI 味”则用 cyan。`[推断]`

#### 10. 签名元素

1. `›` 输入 + `•` 单元格 + `└` 子行 + `⋮` hunk 间隔；`>_` 字标。
2. `Working (34s • esc to interrupt)` 单行 shimmer 状态行（固定在输入框上方）。
3. 会话 banner 圆角 dim 卡片（最大内宽 56），`/status` 卡片的 20 格 `█░` 进度条。
4. App 的 `Worked for…` 聚合活动组 + 右侧五 tab workbench。

**证据缺口**：Codex app 的精确字号 / 行高 / 圆角没有公开 token；App 的用户气泡与代码块头部是推断。2026-07 起 Codex app 已并入 ChatGPT desktop（Codex 视图），部分旧文中的“独立 Codex app”描述已过时。

### Claude

**一句话气质**：暖纸 + 陶土色 + 手记感；CLI 用 `⏺` / `⎿` 建立一套“抄本语法”，App 用衬线问候与 14px 大圆角 composer。`[实测/资料]`

#### 1. 消息布局

- CLI：单列，无 sidebar；用户提示 `>` 前缀（dim gutter）；助手消息 `⏺` 前缀；工具调用 `⏺ Bash(...)` + `⎿` 连接线；没有气泡。`[实测]`（[tui-patterns · Claude Code](https://github.com/LukasParke/tui-patterns/blob/main/claude-code/index.md)）
- CLI：用户行有 `userMessageBackground`（#373737）的整行底色；工具结果缩进 2 空格挂在调用下。`[实测]`
- App：用户消息有气泡；助手回复无底色、直接排在画布上；气泡圆角 = `--cds-radius + .25rem`（默认约 16px），最大宽 85%，长文可折叠；助手文字 inset 4px。`[实测]`（[openclaudeui · Conversation](https://openclaudeui.com/en/docs/components/conversation)）
- 纵向节奏：`chat-turn-gap = chat-body × chat-leading × .75`，`chat-item-gap = chat-body × chat-leading × .5`。`[实测]`
- 时间 / 操作：App 气泡示例有 `10:24` 时间戳、Copy 按钮、Claude 头像占位；CLI 无时间戳。`[实测]`
- Claude Code desktop（2026-04）：左侧会话列表，可拖拽的 pane 网格，side chat（⌘;）。`[资料]`（[Anthropic 博客](https://claude.com/blog/claude-code-desktop-redesign)）

#### 2. 排版

- CLI：终端等宽；bold = 标题 / 文件名 / 计数，dim = 次要，italic = 旁注。`[实测]`
- App：三套字体——anthropic-sans（界面）、anthropic-serif（问候与衬线正文）、anthropic-mono（代码）；开源替代 Inter / Newsreader / JetBrains Mono。`[实测]`
- 字号：正文 16px、行高 1.6–1.7；UI 控件 12–13px；代码 13–14px。`[实测/资料]`
- 衬线只做“问候 / 长文”的语义点缀，不是全局正文。`[实测]`
- 文本色：light #0b0b0b / #52514e / #898781；dark #f0efec / #c3c2b7 / #898781。`[实测]`
- 动效里用 variable font 的 ANIM / ANM2 轴做按钮过冲（80ms→1.32×，120ms overshoot 回落）。`[实测]`

#### 3. 代码块

- CLI：markdown 流式渲染；diff 用背景色——added #225C2B、removed #7A2936，词级 #38A660 / #B3596B；长行截断。`[实测]`
- App：代码块 12px 圆角、36px 头部；复制成功后绿色勾 2.5s 淡出。`[实测]`（[openclaudeui · llms-full](https://openclaudeui.com/llms-full.txt)）
- 代码字体 anthropic-mono；语法高亮主题跟随 `/theme`（CLI 6 套内置主题）。`[实测]`
- 代码块头部通常是语言 / 文件名 + Copy；CLI 无头部。`[实测/推断]`
- Claude Code desktop 的 Changes 面板支持大 changeset 的 diff 查看。`[资料]`

#### 4. 思考 / 推理块

- CLI：状态行 `✻ Reticulating… (esc to interrupt · 42s · 1.2k tokens)`；spinner 12 帧 ping-pong，120ms/帧；动词是 whimsical gerund。`[实测]`
- App：思考中显示计时 + 三点波浪（quiet dots：3 点、3px、间距 3.5px、1.9s 循环，延迟 0 / 0.15 / 0.3s）；完成后变 `Thought for 6s` 可展开。`[实测]`
- 展开用 CSS Grid `0fr → 1fr`，0.2s `cubic-bezier(.19,1,.22,1)`，无高度抖动；状态行进入 0.24s 上浮 6px，退出 0.18s 下沉 4px。`[实测]`
- 推理光晕 1.8s 呼吸；流式期间锁定展开（`isThinkingLive`），不可点折叠。`[实测]`
- CLI 的 extended thinking 展示仍是诉求（[issue #36006](https://github.com/anthropics/claude-code/issues/36006) 请求折叠显示、可展开）。`[资料]`

#### 5. 工具调用块

- CLI：`⏺ Bash(npm test)` → `⎿ 212 passed (ctrl+o to expand)`；`⏺ Update(src/app.ts)` → diff hunk；长输出折叠成 “Called X times” / “+N lines”，Ctrl+O 或点击展开。`[实测]`
- 状态：bullet 颜色 = 状态；运行中 dim 600ms 闪烁，成功绿，失败红；`⚠` 琥珀警告。`[实测]`
- App：MCP 授权卡三态——等待批准（clay 描边）→ 运行中 → 成功 / 拒绝 / 失败；按钮 Allow once / Always allow / Deny。`[实测]`
- Claude Code desktop 三档视图：Verbose / Normal / Summary（工具调用的透明度可调）。`[资料]`
- 审批对话框：圆角框、`❯ 1.` 编号选项、Tab 可给 Yes/No 附加评论。`[实测]`

#### 6. 状态与计时

- CLI 状态行：spinner + gerund + `esc to interrupt` + 秒 + tokens；12 帧 ping-pong，120ms/帧。`[实测]`
- 权限模式常驻 footer：`accept edits on` / `plan mode on` / `manual mode on` / `auto mode on`；`? for shortcuts`。`[实测]`
- 颜色：clay #D77757 是身份色；permission 对话框 #B1B9F9 薰衣草；warning #FFC107；error #FF6B80；success #4EBA65。`[实测]`
- App：计时在 thinking 行；`Thought for 6s`；消息入场 `message-fade-up` 450ms overshoot。`[实测]`
- 计时数字用等宽 / 表格数字（CLI 天然等宽；App 推断）。`[推断]`

#### 7. 输入框

- CLI：**不是盒子**——两条全宽 `─` 规则（promptBorder #888888）+ 中间 `❯ ` 提示行；多行自动长高；占位建议 inline dim；`/`、`@` 补全弹在框上方。`[实测]`
- CLI：底部 footer 显示权限模式、effort、PR 链接、`? for shortcuts`。`[实测]`
- App：composer 是界面里圆角最大的元素——2.0 comfortable 14px / compact 12px（1.x 为 20px）；三态双环阴影（default / hover / focus-within）；自动高 48–384px；模型下拉 + 环形上下文表；`+` 添加内容；Thinking 档位。`[实测]`
- App：IME 保护——compositionend 后 500ms 内的 Enter 不发送。`[实测]`
- Claude Code desktop：会话 sidebar、可拖拽 pane、side chat、usage 按钮。`[资料]`

#### 8. 动效

- App 时长令牌：60 / 120 / 200 / 300 / 450ms；缓动：out `cubic-bezier(.165,.84,.44,1)`、snap `cubic-bezier(.32,.72,0,1)`、overshoot `cubic-bezier(.34,1.3,.64,1)`。`[实测]`
- 思考展开 0.2s `cubic-bezier(.19,1,.22,1)`；状态进 0.24s / 出 0.18s；推理光晕 1.8s；shimmer 3s；skeleton 2s；progress sweep 1.6s `cubic-bezier(.65,0,.35,1)`；pill 过冲 80ms→1.32× + 120ms。`[实测]`
- CLI：spinner 120ms/帧；bullet 600ms 闪；16ms 帧预算；DEC 2026 同步输出。`[实测]`
- 建议 DSH：Claude 模板用 200ms 展开 + 450ms 消息入场，ease-out 用 `cubic-bezier(.165,.84,.44,1)`。`[推断]`

#### 9. 配色与表面

- App：canvas light #FCFCFB / dark #151515；ink #0b0b0b / #f0efec；secondary #52514e / #c3c2b7；muted #898781（两模式相同）。`[实测]`
- 品牌：light brand #c6613f；dark clay #d97757；clay emphasized #c6613f；brand hover #d97757。`[实测]`
- accent 角色是蓝色，不是 clay：text-accent #184f95（light）/ border-accent #86b6ef；clay 保留给 Claude 发起的行为。`[实测]`
- 用户气泡：默认 `--cds-bg-neutral`；个人气泡 light #dde8f7 / dark #193c5f；hover 混 16%。`[实测]`
- CLI：claude/clawd #D77757（shimmer #EB9F7F）、permission #B1B9F9、promptBorder #888888、text #FFFFFF、inactive #999999、subtle #505050、success #4EBA65、error #FF6B80、warning #FFC107、userMessageBackground #373737、selection #264F78。`[实测]`
- 现有模板 accent #D97757 与 clay 一致。`[实测]`

#### 10. 签名元素

1. 陶土 #D97757 + `✻` spinner + `⏺` / `⎿` 抄本语法 + `❯` 提示符 + “Reticulating…” 动名词。
2. Clawd 半块字符吉祥物 + 欢迎 banner（等宽，带版本 / 模型 / cwd）。
3. App 的衬线问候 + 三点 thinking 波浪 + `Thought for Xs` + 14px composer。
4. Claude Code desktop 的并行会话 sidebar 与拖拽 pane 网格。

**证据缺口**：Claude Code CLI 是闭源二进制，证据来自 2.1.245 的字符串与抓帧；App 的 token 来自社区 ASAR 分析，版本 4.4212.0 之后可能再变。

### Gemini

**一句话气质**：Material 3 的圆润 + 一个会呼吸的四角星；界面几乎空，内容像文档，渐变只出现在“智能发生”的地方。`[资料]`

#### 1. 消息布局

- App：**文档而非 feed**——用户 turn 是 trailing 对齐的浅灰 chip（20pt 圆角，右下角 4pt 尖角，12 / 16 内距，约 80% 宽）；助手回复是画布上的纯文本，前面一个 20pt 渐变星。`[资料]`（[AI Web Style · Gemini](https://www.aiwebstyle.com/styles/gemini.html)）
- 助手回复完成后出现操作行：Copy / Regenerate / Share / ⋯（22pt，#5F6368）。`[资料]`
- CLI：用户 `>`、模型 `✦` 前缀；无气泡；全宽。`[实测]`（[tui-patterns · Gemini CLI](https://github.com/LukasParke/tui-patterns/blob/main/gemini-cli/index.md)）
- 会话列宽：iPad 约 720pt 居中；手机 16pt 边距。`[资料]`
- 时间：App metadata 13pt；CLI 无时间戳。`[资料/实测]`
- 2026-05 Neural Expressive 后：回复不再是大段文字墙，重要信息置顶加粗，可内嵌图片、视频、时间线、交互可视化。`[资料]`（[9to5Google](https://9to5google.com/2026/05/19/gemini-app-google-io-2026/)）

#### 2. 排版

- App：Google Sans Flex（可变字重 320–500）+ Google Sans Text；代码 Google Sans Code / Roboto Mono。`[资料]`（[brands.md · Gemini](https://brands.nickharty.com/gemini)）
- 字号：正文 16pt / 1.55（Neural Expressive 后 1.6–1.75）；问候 28–36pt w500；答案标题 20pt；metadata 13pt；代码 14pt。`[资料]`
- 字重：375（大占位）、400 正文、500 标签 / 按钮、600 强调；**不用细体**。`[资料]`
- 无衬线；标题靠字号与字重，不靠全大写。`[资料]`
- CLI：终端等宽；bold 身份 / 结构，gray metadata，italic 认知（“Thinking...”、thought body、witty phrase），删除线表示 canceled。`[实测]`

#### 3. 代码块

- App：底 #F0F4F9（light）/ #282A2C（dark）；圆角 12pt（brands.md 写 16px，取 12–16px 区间）；头部语言标签 13pt #5F6368 + Copy；正文 Roboto Mono 14pt / 1.5，内距 16pt，横向滚动；1pt 边框 #E3E3E3 / #3C3C3C。`[资料]`
- CLI：highlight.js / lowlight 语法高亮，主题随 `/theme`；diff 用整行背景（默认 dark added #005F00 / removed #5F0000）；行号；`+/-`；>5 行跳段用 `═` 分隔。`[实测]`
- CLI 主题多套可选（文档 17 套，源码 19 套），`/theme` 带实时预览。`[实测]`
- 代码块之外的复制：CLI 没有；App 用头部 Copy。`[推断]`

#### 4. 思考 / 推理块

- App：首个 token 前是**三点渐变 thinking 指示**；四角星在思考时旋转 / 脉动；流式回答带渐变 shimmer。`[资料]`
- App 有 thinking 模式的显示 / 隐藏（“Show thinking”）；具体折叠行形态未在公开规范中给精确值。`[资料/推断]`
- CLI：`Thinking...` 块——左侧单竖线 `│`，主题加粗斜体，正文斜体灰；可折叠（`ui.inlineThinkingMode`）。`[实测]`
- CLI：`✦` 是模型消息前缀；“Thinking...” 是 italic；状态行 `⠸ Weighing refactor options (esc to cancel, 12s)`。`[实测]`
- 建议：用渐变星 + 三点作为 busy，不要用 spinner 齿轮。`[推断]`

#### 5. 工具调用块

- CLI：圆角卡片（`╭╮`）；3 列状态槽 `✓ o ⊷ ? - x`（成功 / 待定 / 执行 / 确认 / 取消 / 错误）；sticky header（粗体工具名 + 灰描述 + 内部分隔线）；shell 输出；diff；审批是 `● 1.` 单选列表。`[实测]`
- CLI：工具执行 spinner `⊶ ⊷`（250ms）；取消加删除线。`[实测]`
- App：Neural Expressive 的 `+` 菜单底部 sheet 承载上传与工具（Guided learning / Deep research / Canvas / Create music / Create video / Create image / Personal Intelligence）。`[资料]`
- 审批：`Allow once / Allow for this session / Allow for this file in all future sessions / Modify with external editor / No, suggest changes (esc)`。`[实测]`
- 状态色：success #1E8E3E（dark #81C995）、warning #F9AB00、error #D93025（dark #F28B82）。`[资料]`

#### 6. 状态与计时

- CLI：主 spinner = cli-spinners `dots` 10 帧 × 80ms，颜色在 4s 内循环 Google 品牌渐变（紫→蓝→青→绿→黄→红）；`(esc to cancel, 12s)`；witty phrases 每 5s 换一条。`[实测]`
- App：三点渐变 thinking + 星形脉动；发送按钮在生成时变成停止方块；流式 shimmer。`[资料]`
- CLI footer：context 使用率（灰→50% 警告→100% 错误）、model、cwd、git branch、sandbox 状态、`+added -removed`。`[实测]`
- 计时：`(esc to cancel, 12s)`；CLI 天然等宽。`[实测]`
- 状态色：见上；primary #0B57D0 / #A8C7FA。`[资料]`

#### 7. 输入框

- App：**胶囊 prompt bar**——底 #F0F4F9 / #282A2C；圆角 26pt；最小高 52pt；左右 16pt 边距；左 `+`，中 “Ask Gemini” 16pt #5F6368，右 mic + 36pt 圆形发送按钮（空态透明、有内容 #4285F4、生成时变停止方块）；聚焦 1.5pt 渐变环；最多约 5 行后内部滚动。`[资料]`
- Neural Expressive：pill 输入框 + `+` 底部 sheet + 语音 / Live 内联 + 模型选择器回到左上角 + 背景渐变 + 居中问候。`[资料]`
- CLI：带边框的 InputPrompt（`╭╮`）；占位符 “Type your message or @path/to/file”；`>` 提示符；`!` shell、`*` YOLO、`(r:)` 反向搜索；`@` 文件、`/` 命令（fzf 弹窗）、Tab 排队。`[实测]`
- CLI 新版默认是**无边框 tinted band**（`▄` / `▀` 半行 padding），边框只在 NO_COLOR 下保留。`[实测]`

#### 8. 动效

- App：过渡 0.2s / 0.15s / 0.1s，`cubic-bezier(0.4,0,0.2,1)`（sitepeel 实测）；Neural Expressive 强调 fluid animations + haptics。`[资料]`
- CLI：主 spinner 80ms/帧 + 4s 颜色循环（30ms 重采样）；工具 spinner 250ms；witty phrase 5s；节日主题雪花 150ms/帧；`ui.showSpinner=false` 可完全关。`[实测]`
- 渐变焦点环是“正在听”的签名动效。`[资料]`
- 建议 DSH：100 / 150 / 200ms；`cubic-bezier(.4,0,.2,1)`；focus ring 用 1.5px 渐变 + 2s 呼吸。`[推断]`

#### 9. 配色与表面

- App light：canvas #FFFFFF；container #F0F4F9；high #E9EEF6；highest #DDE3EA；text #1F1F1F / #444746；outline #747775；primary #0B57D0；primary-container #D3E3FD。`[资料]`
- App dark：canvas #131314；container #1E1F20；high #282A2C；highest #333537；text #E3E3E3 / #C4C7C5；primary #A8C7FA。`[资料]`
- 品牌渐变：#4285F4 → #9B72CB → #D96570；星形四色 #3186FF / #FC413D / #FBBC04 / #00B95C。`[资料]`
- 表面 tonal，不用边框；大圆角（9999 胶囊、20–26 圆角）。`[资料]`
- CLI 默认暗色：fg #FFFFFF on #000000；AccentBlue #87AFFF 等 xterm-256 精确色；InputBackground #5F5F5F；diff #005F00 / #5F0000；渐变 #4796E4 → #847ACE → #C3677F。`[实测]`
- 现有模板 accent #4285F4 与 Google Blue 一致。`[实测/资料]`

#### 10. 签名元素

1. 四角星（渐变 spark）+ 渐变焦点环 + 渐变问候文字。
2. 26pt 胶囊 prompt bar + 4pt 尖角的用户 chip。
3. 流式回答的渐变 shimmer + 三点 thinking + 星形脉动。
4. CLI 的渐变 ASCII 字标、`✦` 前缀、彩虹色 spinner。

**证据缺口**：Gemini app 的 “Show thinking” 折叠行精确样式、代码块圆角（12 vs 16）与 App 与 Web 的差异未统一；Neural Expressive 仍在滚动更新（2026-05 起）。

---

## 横向对照表

> 表中每格来自上节对应维度；证据等级与来源不重复标注，见上节和《证据与来源》。

| 维度 | Cursor | Codex | Claude | Gemini |
|---|---|---|---|---|
| **消息布局** | 用户气泡 / 助手无气泡；气泡 640px、列 840px；agent 侧栏 | CLI scrollback 文档；App 三栏；聚合活动组 | CLI 单列 `⏺`/`⎿`；App 用户气泡 16px / 85% | 用户 chip（20pt + 4pt 尖角，右对齐）；助手纯文本；无气泡 |
| **排版** | 系统 UI 13 / 14 / 15；等宽；无衬线 | 等宽 CLI；OpenAI Sans 全无衬线；serif 只营销 | anthropic-sans / serif / mono；16px；衬线问候 | Google Sans Flex；16 / 1.55；无衬线 |
| **代码块** | #141414 底 / 4px / 边框；diff 色条 | CLI 无框；diff 行号 / ⋮ / 整行底；Shiki | 12px 圆角 / 36px 头；diff 底 | #F0F4F9 / 12–16pt；语言 + Copy；Roboto Mono 14 |
| **思考块** | Thinking 展开 → Thought for Xs | 瞬态 Thinking；完成即折叠 | 三点波浪 + 计时 → Thought for 6s；grid 展开 | 三点渐变 + 星形脉动；Show thinking |
| **工具调用** | 行式 Read / Editing / Thought；Worked for 组 | `•` + `└` + `⋮`；审批列表 | `⏺` + `⎿`；MCP 三态卡；审批圆角框 | 圆角卡 + 3 列状态槽；`● 1.` 审批 |
| **状态与计时** | Thought for Xs；Working pill；橙点 | Working (Xs • esc)；shimmer；无进度条 | ✻ gerund（…42s…tokens）；footer badge | (esc to cancel, 12s)；彩虹 spinner |
| **输入框** | 20px 大圆角；模型在上方；context ring；pill | CLI 无框 tint band `›`；App 富文本 + 权限 | CLI 两条横线 `❯`；App 14px 圆角 | 26pt 胶囊；`+` / mic / send；渐变焦点环 |
| **动效** | 极少；抑制切 tab 动画 | shimmer 2.0s；bullet 600ms；Framer Motion | 60–450ms；out / snap / overshoot；三点 1.9s | 0.1–0.2s；spinner 80ms；4s 色环 |
| **配色与表面** | 单蓝 #1372DA；#141414 / #191919 | 终端 cyan；App 用户可换 accent | clay #D97757 + 暖纸 | #4285F4 + 渐变；#FFFFFF / #131314 |
| **签名元素** | Thought for Xs + 20px composer + 单蓝 | `›`/`•`/`└` + Working shimmer + `>_` | `✻`/`⏺`/`⎿` + 陶土 + Clawd | 四角星 + 胶囊 + 渐变焦点环 |

**横向结论**：

1. 四个平台都在做“**去气泡化**”：助手回复一律无气泡、直接是文档；只有用户消息保留气泡 / chip。DSH 的 `--dcui-bubble-radius` 只该作用于用户气泡，助手侧不要再加框。`[资料/推断]`
2. 思考块都收敛为“**一行状态 + 可展开**”：Cursor `Thought for Xs`、Claude `Thought for 6s`、Codex 瞬态 Thinking、Gemini 三点 / Show thinking。`[资料/实测]`
3. 计时都是“**秒级、单行、可中断**”，并且放在状态行里，不放在消息旁边。`[实测]`
4. 只有 Claude 与 Gemini 把“品牌色”放在暖色 / 渐变上；Cursor 与 Codex 是“中性 + 单一功能色”。`[资料/实测]`
5. 输入框的形态就是平台指纹：Cursor 20px 大圆角、Codex 无框 tint band、Claude 两条横线 / 14px 圆角、Gemini 26pt 胶囊 + 渐变环。`[实测/资料]`

---

## 对 DSH 的落地建议

> 这一节是**设计建议**，不是平台事实。现有 `assets/css/conversation/05-theme-conversation.css` 已有 8 个会话 token（圆角 3 + 字号 2 + 行高 1 + 列宽 1 + 消息间距 1）；调研结论是“方向都对”，缺的是 composer 圆角、气泡上限 / 尖角、动效、状态文案与签名装饰。

### 0. 映射原则

| 现有 DSH token | 现状（4 模板） | 调研结论 |
|---|---|---|
| `--dcui-radius-panel` | 8 / 8 / 12 / 16 | ✅ 与四平台一致（Cursor 8、Codex 8、Claude 12、Gemini 16） |
| `--dcui-radius-sm` | 4 / 6 / 8 / 12 | ✅ 一致 |
| `--dcui-bubble-radius` | 8 / 8 / 16 / 20 | ✅ Cursor 8、Claude ≈16、Gemini 20；Codex 无气泡，8 作 App 兜底 |
| `--dcui-body-fs` | 14 / 15 / 16 / 16 | ✅ Cursor classic 14、Codex 15、Claude 16、Gemini 16 |
| `--dcui-leading-normal` | 1.5 / 1.6 / 1.7 / 1.6 | ✅ 方向对；Gemini 可收 1.55，Claude 1.7 可留作“宽松” |
| `--dcui-code-fs` | 12 / 13 / 14 / 13 | ⚠ Gemini 建议 14；其余对 |
| `--dcui-lane-max` | 860 / 820 / 720 / 800 | ✅ Cursor 源码 840（860 可接受）；Claude 720 偏窄但符合“纸张”气质 |
| `--dcui-msg-gap` | 14 / 16 / 22 / 20 | ✅ 与“紧凑 / 宽松”气质一致 |

**建议新增的 CSS 变量**（只加默认值，不改宿主行为；由 lead 决定是否落进 00-tokens 与生成器）：

| 新变量 | 默认 | Cursor | Codex | Claude | Gemini |
|---|---|---|---|---|---|
| `--dcui-composer-radius` | 14px | 20px | 0px | 14px | 26px |
| `--dcui-bubble-max` | 85% | min(640px, 85%) | 85% | 85% | 80% |
| `--dcui-bubble-tail` | 0 | 0 | 0 | 0 | 4px（右下角） |
| `--dcui-code-radius` | 10px | 4px | 0px | 12px | 12px |
| `--dcui-shimmer-dur` | 2s | 2s | 2s | 3s | 1.2s |
| `--dcui-think-dots-dur` | 1.9s | — | — | 1.9s | — |

### 1. Cursor 模板

| 项 | 可直接用的值 | 依据 |
|---|---|---|
| **圆角** | panel 8 · sm 4 · bubble 8 · composer 20 · code 4 | `[实测]` |
| **字号** | body 14（classic）/ 15（Glass）· code 12 · UI 13 · meta 12 | `[实测]` |
| **行高** | 1.5（15/24 = 1.6 的 Glass 口径可选） | `[实测]` |
| **动效** | 90 / 140 / 200ms · `cubic-bezier(.2,.8,.2,1)` · 切 agent tab 0ms | `[实测/推断]` |
| **状态表达** | busy #1372DA · done #41CB7E · warn #F69F16 · error #FF6161 · 计时 “Thought for Xs” + tabular-nums | `[实测]` |
| **输入框形态** | 20px 圆角 · 高 36–200px · 模型选择器在上方 · 上下文环贴旁 · 蓝色发送 · 文件 inline pill | `[实测]` |
| **签名装饰** | `Thought for Xs` 折叠行 + `Worked for…` 分组 + 行内 diff 绿红色条 + agent 状态点 | `[资料]` |

~~~css
html[data-dcui-theme="cursor"] body {
  /* 现有 8 项：调研复核全部成立 */
  --dcui-radius-panel: 8px;
  --dcui-radius-sm: 4px;
  --dcui-bubble-radius: 8px;
  --dcui-body-fs: 14px;
  --dcui-leading-normal: 1.5;
  --dcui-code-fs: 12px;
  --dcui-lane-max: 860px;
  --dcui-msg-gap: 14px;
  /* 建议新增 */
  --dcui-composer-radius: 20px;
  --dcui-bubble-max: min(640px, 85%);
  --dcui-code-radius: 4px;
  --dcui-dur-fast: 90ms;
  --dcui-dur-normal: 140ms;
  --dcui-dur-slow: 200ms;
  --dcui-ease: cubic-bezier(.2, .8, .2, 1);
}
~~~

**状态文案**：运行中 `Thinking` → 完成 `Thought for 2s`；多个动作完成后 `Worked for 12s` 组。**注意**：accent 若要“更像 Cursor”，从 #3794FF 改 #1372DA；若保留 #3794FF，至少把 hover / focus 设到 #288AFC。

### 2. Codex 模板

| 项 | 可直接用的值 | 依据 |
|---|---|---|
| **圆角** | panel 8 · sm 6 · bubble 8 · composer 0（无框 tint band）· code 0 | `[实测]` |
| **字号** | body 15 · code 13 · UI 12–13 | `[实测/资料]` |
| **行高** | 1.6 | `[实测]` |
| **动效** | 90 / 140 / 200ms · `cubic-bezier(.2,.8,.2,1)` · shimmer 2.0s · bullet 600ms | `[实测]` |
| **状态表达** | busy 青 shimmer · done 绿 ✓ · warn 黄（仅暗底）· error 红 ✗ · `Working (Xs • esc to interrupt)` | `[实测]` |
| **输入框形态** | 无框 · 背景向白混 12%（暗）/ 向黑混 4%（浅）· `›` 2 列 gutter · 占位 “Ask Codex to do anything” · 模型+effort 合并标签 | `[实测/资料]` |
| **签名装饰** | `›` / `•` / `└` / `⋮` 语法 + `>_` 字标 + 会话 banner 卡片 + `Worked for…` 聚合组 | `[实测/资料]` |

~~~css
html[data-dcui-theme="codex"] body {
  --dcui-radius-panel: 8px;
  --dcui-radius-sm: 6px;
  --dcui-bubble-radius: 8px;
  --dcui-body-fs: 15px;
  --dcui-leading-normal: 1.6;
  --dcui-code-fs: 13px;
  --dcui-lane-max: 820px;
  --dcui-msg-gap: 16px;
  /* 建议新增：composer 无框是签名；宿主若必须给圆角，用 8px 兜底 */
  --dcui-composer-radius: 0px;
  --dcui-bubble-max: 85%;
  --dcui-code-radius: 0px;
  --dcui-shimmer-dur: 2s;
  --dcui-dur-fast: 90ms;
  --dcui-dur-normal: 140ms;
  --dcui-dur-slow: 200ms;
  --dcui-ease: cubic-bezier(.2, .8, .2, 1);
}
~~~

**状态文案**：`Working (34s • esc to interrupt)`；工具行 `• Ran …` / `• Edited … (+N -M)`；footer `100% context left`。**注意**：accent 现有 #10A37F 是品牌绿；Codex CLI 的语义是 terminal cyan。建议 GUI 用品牌绿，若做“CLI 味”变体再换 cyan。

### 3. Claude 模板

| 项 | 可直接用的值 | 依据 |
|---|---|---|
| **圆角** | panel 12 · sm 8 · bubble 16 · composer 14 · code 12 | `[实测]` |
| **字号** | body 16 · code 14 · UI 13 · 衬线问候 28–32 | `[实测]` |
| **行高** | 1.6–1.7 | `[实测]` |
| **动效** | 60 / 120 / 200 / 300 / 450ms · out / snap / overshoot · 三点 1.9s · 展开 0.2s · 消息入场 450ms | `[实测]` |
| **状态表达** | busy clay #D97757 · done #4EBA65 · warn #FFC107 · error #FF6B80 · `✻ Reticulating… (esc to interrupt · 42s · 1.2k tokens)` | `[实测]` |
| **输入框形态** | CLI 两条横线 + `❯`；App 14px 圆角 · 高 48–384 · 三态双环阴影 · 模型 + 上下文环 | `[实测]` |
| **签名装饰** | clay + `✻` / `⏺` / `⎿` + `❯` + “Reticulating…” + Clawd；App 衬线问候 + `Thought for 6s` | `[实测/资料]` |

~~~css
html[data-dcui-theme="claude"] body {
  --dcui-radius-panel: 12px;
  --dcui-radius-sm: 8px;
  --dcui-bubble-radius: 16px;
  --dcui-body-fs: 16px;
  --dcui-leading-normal: 1.7;
  --dcui-code-fs: 14px;
  --dcui-lane-max: 720px;
  --dcui-msg-gap: 22px;
  /* 建议新增 */
  --dcui-composer-radius: 14px;
  --dcui-bubble-max: 85%;
  --dcui-code-radius: 12px;
  --dcui-dur-fast: 120ms;
  --dcui-dur-normal: 200ms;
  --dcui-dur-slow: 450ms;
  --dcui-ease: cubic-bezier(.165, .84, .44, 1);
  --dcui-shimmer-dur: 3s;
  --dcui-think-dots-dur: 1.9s;
}
~~~

**状态文案**：`✻ Reticulating… (esc to interrupt · 42s · 1.2k tokens)`；`Thought for 6s`；权限徽章 `accept edits on` / `plan mode on`。**注意**：如果主题级覆盖 `--dcui-dur-*` 会波及插件自身控件，建议只在会话层用新变量（如 `--dcui-conv-dur-*`）或保留全局 90/140/200。

### 4. Gemini 模板

| 项 | 可直接用的值 | 依据 |
|---|---|---|
| **圆角** | panel 16 · sm 12 · bubble 20 + 4px 右下尖角 · composer 26 · code 12–16 | `[资料]` |
| **字号** | body 16 · code 14 · UI 13–14 · 问候 28–36 | `[资料]` |
| **行高** | 1.55–1.6 | `[资料]` |
| **动效** | 100 / 150 / 200ms · `cubic-bezier(.4,0,.2,1)` · spinner 80ms · 渐变循环 4s · focus ring 2s | `[资料/实测]` |
| **状态表达** | busy 渐变星 + 三点 · done #1E8E3E / #81C995 · warn #F9AB00 · error #D93025 / #F28B82 · `(esc to cancel, 12s)` | `[资料/实测]` |
| **输入框形态** | 26pt 胶囊 · 最小高 52 · `+` 左 · “Ask Gemini” · mic + 36pt 发送 · 1.5px 渐变焦点环 · 最多约 5 行 | `[资料]` |
| **签名装饰** | 四角星 + 渐变 #4285F4→#9B72CB→#D96570 + 胶囊 + 4pt 尖角 + 流式 shimmer | `[资料]` |

~~~css
html[data-dcui-theme="gemini"] body {
  --dcui-radius-panel: 16px;
  --dcui-radius-sm: 12px;
  --dcui-bubble-radius: 20px;
  --dcui-body-fs: 16px;
  --dcui-leading-normal: 1.6;
  --dcui-code-fs: 14px;
  --dcui-lane-max: 800px;
  --dcui-msg-gap: 20px;
  /* 建议新增 */
  --dcui-composer-radius: 26px;
  --dcui-bubble-max: 80%;
  --dcui-bubble-tail: 4px;
  --dcui-code-radius: 12px;
  --dcui-dur-fast: 100ms;
  --dcui-dur-normal: 150ms;
  --dcui-dur-slow: 200ms;
  --dcui-ease: cubic-bezier(.4, 0, .2, 1);
  --dcui-shimmer-dur: 1.2s;
}
~~~

**状态文案**：`(esc to cancel, 12s)`；三点 thinking；流式 shimmer；发送按钮变停止方块。**注意**：现有 Gemini 模板 body 16 / leading 1.6 / code 13，调研建议 code 14、leading 1.55；4px 尖角是“一眼 Gemini”的关键细节，用 `border-bottom-right-radius: var(--dcui-bubble-tail)`。

### 5. 四模板共用的五态映射

| DSH 五态 | Cursor | Codex | Claude | Gemini |
|---|---|---|---|---|
| **idle** | 低对比灰点 | dim | dim `·` | 中性灰 |
| **busy** | #1372DA + `Thought…` | cyan shimmer + `Working` | clay `✻` + gerund | 渐变星 + 三点 |
| **done** | #41CB7E | 绿 `✓` | 绿 `⏺` | #1E8E3E |
| **warn** | #F69F16 | 黄（仅暗底） | #FFC107 | #F9AB00 |
| **error** | #FF6161 | 红 `✗` | #FF6B80 | #D93025 / #F28B82 |

> 现有 DSH 已用宿主五态 token（`--dcui-state-*`），模板不要另造状态色；上表只用于“模板 accent 与状态色如何搭配”的核对。`[推断]`

### 6. 输入框形态对照（可直接抄）

| 模板 | 圆角 | 高度 | 提示符 / 占位 | 右侧控件 | 焦点 |
|---|---|---|---|---|---|
| **Cursor** | 20px | 36–200px | 占位 “Plan, search, build anything.” | 模型（上方）、context ring、mic、蓝发送 | 蓝描边 |
| **Codex** | 0（无框） | 内容驱动 | `›` 2 列 gutter · “Ask Codex to do anything” | 模型+effort、权限、回形针、mic | tint band 加深 |
| **Claude** | 14px（CLI 无圆角，两条横线） | 48–384px | `❯` / 占位（App 文案未统一） | 模型、context ring、`+` | 双环阴影 |
| **Gemini** | 26px | 52px 起，约 5 行 | “Ask Gemini” | `+`、mic、36pt 发送 / 停止 | 1.5px 渐变环 |

### 7. 签名装饰（CSS-only 可做）

| 模板 | 签名装饰 | 做法建议 |
|---|---|---|
| **Cursor** | `Thought for Xs` 行、`Worked for…` 组、diff 色条 | 左缘 2px 渐变条（沿用现有状态条手法）；计时 `font-variant-numeric: tabular-nums` |
| **Codex** | `›` 前缀、`•` / `└` 缩进、`Working` shimmer、`>_` 字标 | `::before` 放 glyph，`aria-hidden`；shimmer 用 2.0s 线性渐变 |
| **Claude** | clay 点、`✻` / `⏺` / `⎿`、衬线问候 | 问候区用 `Georgia, "Songti SC", serif`；clay 只做身份色 |
| **Gemini** | 四角星、4pt 气泡尖角、渐变 focus ring | 星形用 4 段 `linear-gradient` + `mask`；focus ring 用 `background: linear-gradient(...) border-box` |

### 8. 与现有模板的差异清单（按收益排序）

1. **Gemini**：`--dcui-code-fs` 13 → 14；`--dcui-leading-normal` 1.6 → 1.55；新增 4px 尖角与 26px composer；渐变焦点环。
2. **Claude**：新增 14px composer、12px 代码块圆角；会话动效 200ms 展开 / 450ms 入场；衬线问候（anthropic-serif 的开源替代）。
3. **Cursor**：新增 20px composer、640px 气泡上限、4px 代码块；accent 在 #1372DA 与 #3794FF 之间做一次决定。
4. **Codex**：新增无框 composer（或 0 圆角兜底）与 2.0s shimmer；15 / 1.6 / 13 保持不变。
5. **全局**：以上新变量必须给默认值（否则组件层引用会整条失效）；不要改宿主 `--dsh-*` 与 `--dsw-*`。

### 9. 不建议照搬

- **专有字体**：Cursor Gothic、Berkeley Mono、Anthropic Sans/Serif/Mono、OpenAI Sans、Google Sans Flex 都不能打包分发；用系统栈 / 开源替代（Inter、Newsreader、JetBrains Mono、Georgia、Songti SC）。
- **终端 glyph**：`⏺`、`⎿`、`›`、`•`、`└`、`⋮` 在 GUI 里只做装饰，必须 `aria-hidden="true"`，不要进复制文本。
- **混合品牌色**：不要把 Cursor 的单蓝、Codex 的 cyan、Claude 的 clay、Gemini 的渐变混进同一模板；每套模板只保留一个主 accent。
- **反模式**：不要照搬“复制藏在 ⋯ 菜单”“没有时间戳”；DSH 保留常显的复制与时间。
- **每个工具行一个 spinner**：Codex 的单一状态行是刻意设计，避免底部 pane 纵向抖动。
- **动效**：遵守 `prefers-reduced-motion` 与现有 `html[data-dcui-motion="off"]`；shimmer 只给“正在工作”的状态行，不要给正文。

### 10. 验收建议（门禁）

- 四套模板的 8 个现有 token 全部有值；新增 token 在 `:root` 有默认。
- 每套模板至少一条“签名装饰”规则能在 `[data-chat-flow]` 内命中。
- 状态色与 surface 的对比度：文本 ≥ 4.5:1，非文本 ≥ 3:1（用 DSH 的宿主 token 解析后值算）。
- `prefers-reduced-motion: reduce` 下动画归零；`data-dcui-motion="off"` 仍生效。
- 不新增裸 hex 到组件层（模板 token 例外）。

---

## 证据与来源

### 平台来源

| # | 平台 | 来源 | 支撑结论 | 等级 |
|---|---|---|---|---|
| 1 | Cursor | [Cursor Docs: Agents Window](https://cursor.com/docs/agent/agents-window) | 侧栏 / 线程 / 多 workspace | `[资料]` |
| 2 | Cursor | [Cursor 3 发布博客](https://cursor.com/blog/cursor-3) | agent-first 新界面、diffs view、browser | `[资料]` |
| 3 | Cursor | [Cursor 2.0 changelog](https://cursor.com/changelog/2-0) | 多 agent 侧栏、inline 文件 pill、Prompt UI | `[资料]` |
| 4 | Cursor | [Cursor Docs: Prompting](https://cursor.com/docs/agent/prompting) | 模型选择器位置、context ring、mic、@ | `[资料]` |
| 5 | Cursor | [Cursor 论坛 171250](https://forum.cursor.com/t/how-do-i-view-thoughts-in-expanded-mode/171250) | Thinking 展开 → Thought for Xs、Tool Call Density、Worked for… | `[资料]` |
| 6 | Cursor | [OpenAgents · Cursor 3.31.15 拆解](https://github.com/OpenAgentsInc/openagents/blob/main/docs/research/cursor/08-color-schemes-and-design-system.md) | Cursor Dark 色值、composer 840 / 20px、bubble 640、15/24、tabular-nums、切 tab 抑制动画 | `[实测]` |
| 7 | Cursor | [design-md-hub · Cursor](https://github.com/dhananjay6561/design-md-hub/blob/main/brands/cursor/DESIGN.md) | 气泡 8px / #1d1d1d、助手无气泡、代码块 #141414、95% 无彩色 | `[资料]` |
| 8 | Cursor | [VS Code dark_modern.json](https://github.com/microsoft/vscode/blob/main/extensions/theme-defaults/themes/dark_modern.json) | Dark Modern 色值（link #4daafc、button #0078D4） | `[实测]` |
| 9 | Cursor | [theuiindex · Cursor composer](https://theuiindex.com/elements/1ce5ed35-6424-4675-949c-14dcdff1c570/agent-prompt-composer-with-agent-and-model-picker-cursor) | 占位 “Plan, search, build anything.” | `[资料]` |
| 10 | Codex | [tui-patterns · Codex CLI index](https://github.com/LukasParke/tui-patterns/blob/main/codex-cli/index.md) | scrollback 模式、布局、审批、状态行 | `[实测]` |
| 11 | Codex | [tui-patterns · Codex CLI visuals](https://github.com/LukasParke/tui-patterns/blob/main/codex-cli/visuals.md) | 色值、shimmer 2.0s / 32ms、600ms、diff 色、glyph、banner 56 | `[实测]` |
| 12 | Codex | [openai/codex · styles.md](https://github.com/openai/codex/blob/main/codex-rs/tui/styles.md) | ANSI-first 配色规则、cyan / green / red / magenta | `[实测]` |
| 13 | Codex | [openai/codex · shimmer.rs](https://github.com/openai/codex/blob/main/codex-rs/tui/src/shimmer.rs) | shimmer 算法与 2.0s / 32ms | `[实测]` |
| 14 | Codex | [openai/codex · status_indicator_widget.rs](https://github.com/openai/codex/blob/main/codex-rs/tui/src/status_indicator_widget.rs) | Working 状态行、无全局进度条、3 行 detail | `[实测]` |
| 15 | Codex | [Codex app UX 研究（cezar）](https://github.com/open-mercato/cezar/blob/main/.ai/analysis/cockpit-ui-redesign/agent-desktop-apps-ux.md) | 三栏、workbench、活动组、composer、OpenAI 排版 | `[资料]` |
| 16 | Codex | [Codex app 设置](https://learn.chatgpt.com/docs/reference/settings) | Appearance：accent / background / foreground / UI+code font | `[资料]` |
| 17 | Codex | [Codex 主题拆解](https://codex.danielvaughan.com/2026/03/30/codex-app-theming-customisation) | codex-theme-v1、内置 / 合作主题 | `[资料]` |
| 18 | Codex | [issue #19891](https://github.com/openai/codex/issues/19891) | “Worked for…” 聚合摘要、Edited N files | `[资料]` |
| 19 | Codex | [issue #46360](https://github.com/openai/codex/issues/46360)、[#23250](https://github.com/openai/codex/issues/23250)、[#60747](https://github.com/openai/codex/issues/60747) | reasoning 块完成即折叠 / 默认折叠 / 展开按钮缺失 | `[资料]` |
| 20 | Claude | [tui-patterns · Claude Code index](https://github.com/LukasParke/tui-patterns/blob/main/claude-code/index.md) | 单列、`⏺`/`⎿`、spinner、footer、权限模式、双 renderer | `[实测]` |
| 21 | Claude | [tui-patterns · Claude Code visuals](https://github.com/LukasParke/tui-patterns/blob/main/claude-code/visuals.md) | 色值、120ms / 600ms、banner、composer 两条横线、glyph | `[实测]` |
| 22 | Claude | [openclaudeui · Conversation](https://openclaudeui.com/en/docs/components/conversation) | 气泡 / 思考折叠 / composer 14px / 48–384 / IME 保护 | `[实测]` |
| 23 | Claude | [openclaudeui · llms-full](https://openclaudeui.com/llms-full.txt) | 三点 1.9s、grid 展开 0.2s、状态进出、代码块 12px / 36px、motion tokens、色值 | `[实测]` |
| 24 | Claude | [Anthropic · Claude Code desktop redesign](https://claude.com/blog/claude-code-desktop-redesign) | 并行会话 sidebar、拖拽 pane、Verbose/Normal/Summary、usage | `[资料]` |
| 25 | Claude | [Claude Code docs · fullscreen](https://code.claude.com/docs/en/fullscreen)、[statusline](https://code.claude.com/docs/en/statusline) | renderer、jump pill、statusline 行 | `[资料]` |
| 26 | Claude | [claude-code issue #36006](https://github.com/anthropics/claude-code/issues/36006) | CLI extended thinking 折叠 / 展开诉求 | `[资料]` |
| 27 | Gemini | [tui-patterns · Gemini CLI index](https://github.com/LukasParke/tui-patterns/blob/main/gemini-cli/index.md) | 布局、footer、主题、审批、thinking 可折叠 | `[实测]` |
| 28 | Gemini | [tui-patterns · Gemini CLI visuals](https://github.com/LukasParke/tui-patterns/blob/main/gemini-cli/visuals.md) | 色值、渐变、80ms / 4s、glyph、Thinking 块 | `[实测]` |
| 29 | Gemini | [gemini-cli · theme.ts](https://github.com/google-gemini/gemini-cli/blob/main/packages/cli/src/ui/themes/theme.ts) | 默认主题色、渐变、diff 色 | `[实测]` |
| 30 | Gemini | [Google Design · Gemini AI Visual Design](https://design.google/library/gemini-ai-visual-design) | 渐变、圆形、四色点、motion 原则 | `[资料]` |
| 31 | Gemini | [9to5Google · Neural Expressive](https://9to5google.com/2026/05/19/gemini-app-google-io-2026/) | pill prompt、+ sheet、voice/Live、模型选择器、渐变背景 | `[资料]` |
| 32 | Gemini | [brands.md · Gemini](https://brands.nickharty.com/gemini) | Google Sans Flex、色值、user chip / prompt / code block | `[资料]` |
| 33 | Gemini | [AI Web Style · Gemini](https://www.aiwebstyle.com/styles/gemini.html) | 20pt chip + 4pt 尖角、26pt prompt、36pt send、渐变环、代码块 | `[资料]` |
| 34 | Gemini | [sitepeel · Gemini](https://sitepeel.dev/design-md/gemini.google.com) | 0.1–0.2s 过渡、cubic-bezier(0.4,0,0.2,1)、9999 pill | `[资料]` |

### 关键数值速查

| 数值 | 值 | 来源 |
|---|---|---|
| Cursor composer 圆角 / 最大宽 | 20px / 840px | #6 |
| Cursor 气泡最大宽 | min(640px, 100%) | #6 |
| Cursor 会话正文 | 15px / 24px（Glass）· 14px / 22px（classic） | #6 |
| Cursor Dark chrome / editor / accent | #141414 / #191919 / #1372DA | #6 |
| Codex shimmer 周期 / 帧 | 2.0s / 32ms | #11、#13 |
| Codex 状态行 | Working (34s • esc to interrupt) | #14 |
| Codex 无框 composer 混合 | 12% white（dark）/ 4% black（light） | #11 |
| Claude composer 圆角 / 高 | 14px（2.0 comfortable）/ 48–384px | #22 |
| Claude thinking 三点 | 1.9s，3px 点，3.5px 间距 | #23 |
| Claude 消息入场 | 450ms overshoot | #22 |
| Claude clay / canvas | #D97757 / #FCFCFB（light）· #151515（dark） | #23 |
| Gemini prompt 圆角 / 最小高 | 26pt / 52pt | #33 |
| Gemini user chip 圆角 / 尖角 | 20pt / 4pt | #33 |
| Gemini 渐变 | #4285F4 → #9B72CB → #D96570 | #32、#33 |
| Gemini 过渡 | 0.1 / 0.15 / 0.2s，cubic-bezier(0.4,0,0.2,1) | #34 |

### 复核命令（可选）

- 重新拉取 tui-patterns 三份文档：`curl -sL https://raw.githubusercontent.com/LukasParke/tui-patterns/main/{claude-code,codex-cli,gemini-cli}/index.md`（Windows 用 PowerShell 的 `Invoke-WebRequest`）。
- Claude token 全文：`https://openclaudeui.com/llms-full.txt`。
- Cursor 拆解：`https://github.com/OpenAgentsInc/openagents/blob/main/docs/research/cursor/08-color-schemes-and-design-system.md`。
- 官方主题源：`https://github.com/microsoft/vscode/blob/main/extensions/theme-defaults/themes/dark_modern.json`、`https://github.com/google-gemini/gemini-cli/blob/main/packages/cli/src/ui/themes/theme.ts`、`https://github.com/openai/codex/blob/main/codex-rs/tui/styles.md`。

> 说明：本文引用的“实测”均为**公开的源码级拆解 / PTY 抓帧**，不是本机对四客户端的重新截图；版本与 URL 已标注，落地前请用 DSH 实际主题值复核。`[推断]` 条目仅用于设计建议，不应写进“平台事实”。

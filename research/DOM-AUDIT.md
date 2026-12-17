# DSH 会话界面 DOM 审计（DOM-AUDIT）

> 面向 dsh-cursor-ui「双层皮肤」的宿主选择器与 CSS 变量依据。
> 审计日期：2026-12-15 00:23–00:50（Asia/Shanghai）
> 宿主：DeepSeekRuntime 0.3.0-rc.2（`resources/app.asar/dsh/package.json` → `@deepseek-ai/dsh-desktop-runtime@0.3.0-rc.2`；`dsh-client-ui-chat`、`dsh-client-ui-conversation` 同为 0.3.0-rc.2）
> 当前 GUI：http://127.0.0.1:53080

证据等级（本文每条结论都标注）：
- **【源码】** 从本机安装的 `DeepSeekRuntime/resources/app.asar` 内 `@deepseek-ai/dsh-client-ui-*/src` 的 .tsx / .module.css 直接读到（真实安装包，0.3.0-rc.2；路径按各人安装位置而异）。
- **【实测】** 本机 `.state/diag.json`（2026-12-15 00:29 的 v2 诊断快照，18 个 flow 元素）+ 当前窗口截图（00:44，运行状态行可见）。
- **【历史实测】** v2.13.0 的 `work/dsh-cursor/verification/client-report.jsonl`（见 `work/dsh-cursor/research/DSH-DOM-MAP-v2.24.0.md`）。
- **【推断】** 由源码结构组合出的选择器，未在 live DOM 逐条验证。

---

## 0. 结论速览（最稳的 10 个钩子）

| 用途 | 首选稳定钩子 | 等级 |
|---|---|---|
| 会话流列 | `[data-chat-flow]` | 源码 + 实测 |
| 流项（消息行） | `[data-chat-flow-kind]` / `[data-chat-anchor-key]` | 源码 |
| 用户气泡 | `[data-chat-flow-kind="user"] [data-message-bubble]` | 源码 + 实测 |
| 输入框卡片 | `[data-composer-card]` | 源码 + 实测 |
| 输入编辑区 | `[data-composer-input]`（contenteditable，不是 textarea） | 源码 |
| 停止按钮 | `[data-composer-card] button[aria-label="停止生成"]` | 源码 |
| 运行状态行 | `[data-chat-running]:not([data-holding])` | 源码 + 实测 |
| 思考块 | `[data-variant="think"]`（`data-state="running|ok"`） | 源码 |
| 工具块 | `[data-chat-flow-kind="tool-call"] [data-variant][data-tool][data-state]` | 源码 |
| 代码块 | `div.md-code-block`（`[data-code-block-banner]` / `[data-code-block-content]`） | 源码 |

### 0.1 对任务书里「已知类名」的更正（0.3.0-rc.2 实测）

任务书给的 `BE0jCW_title / BE0jCW_root / ...` 是 **ChatGroupSeat（过程组头）**，不是思考块。
0.3.0-rc.2 的 `.state/diag.json` 里 live 元素链是：
`V4vHZW_older → V4vHZW_flowItem → hE4tRW_root/label（本轮过程按钮）→ BE0jCW_root/title/leading/activityIcon/chevron → _0KdI3W_root/content/text（TextShimmer）→ BE0jCW_body/expandedBody/content`。
哈希前缀对照见 §6。**思考块改用 `[data-variant="think"]`**（ReasoningRow.tsx），不要再按 `BE0jCW_*` 找思考块。

---

## 1. 选择器清单表

### 1.1 会话区（A）

| 用途 | 选择器（稳定的） | 依据（哪个类/属性） | 风险 |
|---|---|---|---|
| 会话流列 | `[data-chat-flow]` | ChatView.tsx：`<div className={css.column} data-chat-flow="" ...>` | ⚠ 嵌套：ChatGroupSeat.tsx 的 `[data-step-process-content]` 也有 `data-chat-flow`；`querySelector` 命中最外层，后代选择器会同时命中组内 |
| 流项行 | `[data-chat-anchor-key]` / `[data-chat-flow-key]` / `[data-chat-node-key]` | ChatNodeSeat.tsx 外层 div.flowItem | group 行的 anchor-key 是 `group:<key>`；子项 flow-key 为 `JSON.stringify([key, groupPart])` |
| 流项类别 | `[data-chat-flow-kind="user|assistant-step|tool-call|turn-process|turn-tail|steering|context|command|compaction|manual-compaction|inherited-history|model-retry|turn-error|turn-max-tokens|turn-trigger|system-prompt|unknown"]` | ChatNodeSeat.tsx `data-chat-flow-kind={routedNode.kind}` | 值清单来自 register-node-renderers.ts + tool/apply.ts 注册的 key |
| 组内角色 | `[data-chat-group-part="reasoning|response"]` | ChatNodeSeat.tsx | 只有被分组的 assistant 行才有 |
| 用户消息行 | `[data-chat-flow-kind="user"]` | 同上 | 刚发出、尚未落库的回显行不是 user，见下一行 |
| 本地回显 / 待发 | `[data-submission-echo]` / `[data-pending-steering]` / `[data-chat-steering-batch="start"]` | MessageItem.tsx UserStyleBubble | 回显在 durable 节点到达后消失 |
| 用户气泡 | `[data-chat-flow-kind="user"] [data-message-bubble]` | UserContent.tsx `<UserMessageBubble data-message-bubble="" ...>` | `data-message-bubble` 同样出现在 echo/pending 行；需要限定 user 时加 `[data-chat-flow-kind="user"]` |
| 用户附件 | `[data-message-attachments]` | UserContent.tsx | — |
| 助手消息 | `[data-chat-flow-kind="assistant-step"]` | 注册 key `assistant-step` | — |
| 流式标记 | `[data-streaming]` | AssistantMarkdown.tsx root；ReasoningRow 摘要 span 也有 | 不区分「正文流式」与「思考摘要流式」 |
| 思考块 | `[data-variant="think"]` | ReasoningRow.tsx：`data-variant="think" data-state={running?'running':'ok'} data-expanded data-preview` | 工具块的 data-variant 是 search/read/bash/... 不会撞 |
| 思考块标题行 | `[data-variant="think"] [data-disclosure-row]`（`role="button" aria-expanded`） | DisclosureRow.tsx（expandOnRowClick 时 row 即按钮） | 展开态用 `[data-expanded]` 或 `[aria-expanded="true"]` |
| 思考块折叠态摘要 | `[data-variant="think"] [data-preview]` / `[data-streaming]` | ReasoningRow.tsx | — |
| 思考正文槽 | `[data-slot="conversation.chat.reasoning.body"]` | ReasoningRow renderSlot | — |
| 工具块 | `[data-chat-flow-kind="tool-call"] [data-variant][data-tool][data-state]` | ToolRow.tsx root div：`data-variant data-tool={toolName} data-state` | `data-variant` 取值：search/read/bash/write/edit/code/others |
| 工具状态 | `[data-state="preparing|running|ok|error|stopped"]` | ToolRow.tsx / tool-call-model.ts | 状态枚举见 tool-call-model.ts:20 |
| 工具错误输出 | `[data-error]` | ToolRow.tsx ioText / bash-sample | — |
| 工具子调用 | `[data-chat-call-id]` / `[data-subcalls]` / `[data-subcalls-omitted]` | ToolCallTree.tsx | — |
| 过程组（折叠） | `[data-step-process]`（根上还有 `[data-chat-group-key]`） | ChatGroupSeat.tsx | live 实测类名前缀 BE0jCW_* |
| 过程组头 | `[data-step-process] button[data-process-activity][aria-expanded]` | ChatGroupSeat.tsx ProcessGroupHeader | 图标/箭头：`[data-step-process-icon]` / `[data-step-process-chevron]` |
| 过程组体 | `[data-step-process-body]` / `[data-step-process-content]` | ChatGroupSeat.tsx | 组体带 `data-chat-flow`（嵌套源） |
| 过程组展开模式 | `[data-group-expanded-mode]` | ChatGroupSeat.tsx | — |
| 本轮过程按钮（时长） | `button[data-turn-process]`（带 `data-turn-process-messages` / `-tool-calls` / `-subagents`、`data-open`、`aria-expanded`） | TurnProcessNodeView.tsx | disabled 时是纯「已完成，用时 X」行；live 实测类名前缀 hE4tRW_* |
| Turn 尾（动作行） | `[data-turn-tail]`（值为轮次号）+ `[data-actions-reveal="always|hover"]` | TurnTailNodeView.tsx | — |
| 消息动作行 | `[data-clock="start|end"]` | MessageIconActions.tsx | 用户消息 start，助手 Turn 尾 end |
| 消息时间 | `[data-clock] span[class*="_timeStart"]` / `span[class*="_timeEnd"]` | MessageIconActions.tsx `css.timeStart/timeEnd` | 后缀稳定、前缀随构建变；结构兜底：`[data-clock="start"] > span:first-child`、`[data-clock="end"] > span:last-child`（源码渲染顺序） |
| 复制按钮 | `[data-clock] button[aria-label="复制"]` | aria-label = t('copy') / t('copied') | 文案本地化；跨语言用 `[data-clock] button` 更稳 |
| 分支按钮 | `[data-clock] button[aria-label="在新对话中分支"]` | t('message.branch') | 同上 |
| 本轮用量按钮 | `[data-clock="end"] button[aria-haspopup="dialog"]` | TurnUsagePanel.tsx | 仅 detailed 模式出现 |
| 历史加载条 | `[data-chat-history="more|loading|processing|error|start"]` | ChatView.tsx `.older` div | 按钮在内部：`[data-chat-history] button` |
| 回到底部 | `button[aria-label="回到底部"]` | ChatView.tsx | — |
| 文本交互层 | `[data-text-interaction-surface]` | ChatView.tsx | — |
| 尾部占位 / 跟随 | `[data-chat-turn-spacer]` / `[data-chat-following-tail]` | ChatView.tsx | — |
| 代码块 | `div.md-code-block` | CodeBlock.tsx：`clsx(css.block, 'md-code-block', ...)` | 稳定字面量类名，推荐首选 |
| 代码块头部 | `[data-code-block-banner]` | CodeToolbar.tsx | 语言标签在 `.heading > span:first-child`（哈希类） |
| 代码块内容 | `[data-code-block-content]` | CodeBlock.tsx | — |
| 代码块换行/行号 | `[data-code-wrap]` / `[data-line-numbers]` | CodeBlock.tsx | 属性值为空串或 undefined，用 `[data-code-wrap]` 判存在 |
| 代码块复制/换行按钮 | `[data-code-block-banner] button[aria-label]` | CodeToolbar.tsx | aria-label 本地化（复制/已复制/自动换行…） |
| 代码围栏槽 | `[data-slot="conversation.chat.markdown.fence"]` | ChatView.tsx renderSlot | — |
| markdown 宽表 | `.md-table-wide` | render.tsx | — |
| 继承历史分隔 | `[role="separator"][aria-label]` | MessageItem.tsx | aria-label 本地化 |
| 滚动容器 | `[data-conversation-scroll]` | ConversationContent.tsx | — |
| 会话内容根 | `[data-conversation-content]` / `[data-conversation-session]` / `[data-content-phase]` / `[data-conversation-region="chat"]` | ConversationContent.tsx | — |

### 1.2 输入框（B）

| 用途 | 选择器（稳定的） | 依据（哪个类/属性） | 风险 |
|---|---|---|---|
| composer 外层槽 | `[data-slot="conversation.composer.bar"]` | ConversationContent.tsx renderSlot | 槽锚点可能 display:contents，不要当盒子 |
| 输入框卡片 | `[data-composer-card]` | InputBar.tsx `<div className={css.card} data-composer-card>` | — |
| 卡片内 overlay 锚 | `[data-composer-overlay]` | InputBar.tsx overlayAnchor | live diag 的 `cardCls` 实测为 `GRgSLq_overlayAnchor` |
| dock（卡片下方） | `[data-composer-dock]` | InputBar.tsx | — |
| 编辑区 | `[data-composer-input]`（`[role="textbox"][aria-multiline="true"][contenteditable="true"]`） | ComposerContentEditable.tsx | **不是 textarea**；`contenteditable` 只有 editor 存在且 editable 时才是 true |
| 滚动包 | `[data-input-scroll]` | DraftEditor.tsx | 14 行上限的滚动体 |
| 占位符元素 | `[data-composer-placeholder]` | DraftEditor.tsx | 空草稿时才渲染 |
| 输入阶段 | `[data-composer-input][data-phase="plain|adjudicating|claimed|submitting|sending"]` | DraftEditor.tsx + contract/input.ts:332 | 无 input 时是 `inert` |
| 占位文案 | `[data-composer-input][data-placeholder]` / `[aria-label]` | DraftEditor.tsx | 占位文案随状态变（默认/计划/steerQueue/不可用） |
| 附件槽 | `[data-slot="conversation.input.attachments"]` | InputBar.tsx | — |
| 命令/附件按钮 | `[data-composer-card] button[aria-label="添加文件或调用指令"]` | t('input.commands') | — |
| 隐藏文件 input | `[data-composer-card] input[type="file"][hidden][multiple]` | InputBar.tsx | — |
| 权限 / 计划 / 模型 | `[data-slot="conversation.input.permission"]` / `...plan` / `...model` / `...right` / `...left` / `...activity` | InputBar.tsx renderSlot | — |
| 停止按钮 | `[data-composer-card] button[aria-label="停止生成"]` | InputBar.tsx：`interruptible = running && steeringAvailable && sending` | 只在「运行中且可插话且发送中」出现；另一条 Stop 路径是 primaryStops（主按钮变成停止） |
| 主按钮（发送/停止/重试） | `[data-composer-card] button[aria-busy][data-sending]` 或 `[data-composer-card] button[aria-label]` | primaryLabel = 发送消息 / 正在发送消息 / 排队发送 / 插话发送 / 继续生成 / 停止生成 | aria-label 随状态变，不能只认「发送消息」 |
| 状态胶囊 | `[data-composer-stat="activity"]` / `[data-composer-stat="usage"]` | StatsPills.tsx | 每胶囊是 span 锚点；dialog 版内部是 button[aria-haspopup=dialog] |
| 上下文计量 | `[data-composer-dock]` 内（ContextMeter，无稳定 data-*） | ContextMeter.tsx | 只能按位置/文案兜底 |

### 1.3 全局（D）

| 用途 | 选择器（稳定的） | 依据（哪个类/属性） | 风险 |
|---|---|---|---|
| 侧栏槽 | `[data-slot="sidebar"]` | 宿主自身 CSS + 既有插件都在用 | — |
| 侧栏滚动区 | `[data-sidebar-scrollport]` | SidebarRoot.tsx | — |
| 侧栏折叠态 | `[data-sidebar-collapsed]` / `[data-sidebar-drawer]`（在 AppFrame 根上） | AppFrame.tsx | 根上还有 `[data-dragging]` / `[data-animating]` |
| 右栏 | `[data-rightbar-col]` / `[data-rightbar-collapsed]` / `[data-rightbar-fullscreen]` | AppFrame.tsx | — |
| 全局面板 | `[data-global-panel]` | AppFrame.tsx MainPanel | 有值时表示非会话主面板 |
| 顶栏 | `header[data-window-drag]` + `[data-conversation-header-leading]` | ConversationHeader.tsx | — |
| 会话标签页 | `[data-conversation-tabs]` | ConversationSession.tsx | — |
| 底栏 / 覆盖层 / 前导座 | `[data-shell-bottom]` / `[data-shell-overlay]` / `[data-shell-leading]` | AppFrame.tsx | — |
| 暗色模式 | `body[data-ds-dark-theme]` | boot-theme.ts | 系统偏好：`@media (prefers-color-scheme: dark)` |
| 平台 | `html[data-platform]` / `html[data-windows-titlebar]` | AppFrame.tsx | — |
| 滚动条 | `::-webkit-scrollbar*` + `--dsh-scrollbar-*` | theme/src/styles/scrollbar.css | — |
| 选中文本 | `::selection` + `--dsw-alias-bg-document-selection` | — | — |

---

## 2. 会话区 DOM 树示意（0.3.0-rc.2）

```
[data-conversation-content]                       ConversationContent .body
├─ [data-conversation-session=…] [data-content-phase=…] [data-conversation-region="chat"]
└─ [data-conversation-scroll]                     .scrollBody（滚动体）
   ├─ [data-slot="conversation.session"]           display:contents（不要画盒子）
   │  └─ div (ConversationRoot .root)
   │     └─ [data-chat-flow]                        ChatView .column（列宽 = --dsh-chat-content-width）
   │        ├─ div[data-chat-history="more|loading|processing|error|start"]   .older
   │        │  └─ button > span × 5（仅当前态可见）
   │        ├─ [data-slot="conversation.chat.flow"] display:contents
   │        │  ├─ div.flowItem[data-chat-flow-kind="turn-process"]
   │        │  │    [data-chat-anchor-key][data-chat-flow-key][data-chat-node-key][data-chat-turn]
   │        │  │  └─ button[data-turn-process="N"]
   │        │  │       [data-open][data-turn-process-messages][data-turn-process-tool-calls]
   │        │  │       [data-turn-process-subagents][aria-expanded][disabled?]
   │        │  │       ├─ span.label > span（正文）+ span.durationNumber（数字，等宽 tabular）
   │        │  │       └─ svg.chevron
   │        │  ├─ div[data-step-process][data-chat-group-key][data-chat-flow-key][data-chat-turn]
   │        │  │    [data-group-expanded-mode?]
   │        │  │  ├─ div > button[data-process-activity][aria-expanded][aria-controls]
   │        │  │  │      ├─ span.leading > span.activityIcon[data-step-process-icon] + span.chevron[data-step-process-chevron]
   │        │  │  │      └─ TextShimmer (span[class*="_root"])
   │        │  │  ├─ div[data-step-process-body][data-scroll-up?][data-scroll-down?]
   │        │  │  │  └─ div[data-step-process-content][data-chat-flow]   ← 嵌套 data-chat-flow
   │        │  │  │     ├─ div.flowItem[data-chat-flow-kind="assistant-step"][data-chat-group-part="reasoning"]
   │        │  │  │     │  └─ div[data-variant="think"][data-state="running|ok"][data-expanded?][data-preview?]
   │        │  │  │     │     └─ div[data-open?] > div[data-disclosure-header] > div[data-disclosure-row]
   │        │  │  │     │          [role=button][aria-expanded][data-expandable]
   │        │  │  │     └─ div.flowItem[data-chat-flow-kind="tool-call"]
   │        │  │  │        └─ div[data-variant][data-tool][data-state][data-inspect-scope]
   │        │  │  │           └─ div[data-disclosure-header] > div[data-disclosure-row][role=button][aria-expanded]
   │        │  │  ├─ div.flowItem[data-chat-flow-kind="assistant-step"][data-chat-group-part="response"]
   │        │  │  │  └─ div[data-streaming?]                    AssistantMarkdown .root
   │        │  │  │     └─ div (.body)
   │        │  │  │        ├─ div (MarkdownText，哈希类；[data-text-interaction-source?])
   │        │  │  │        │   ├─ p / ul / ol / table / blockquote …
   │        │  │  │        │   └─ div.md-code-block[data-code-wrap?][data-line-numbers?]
   │        │  │  │        │        ├─ div[data-code-block-banner] > div > span + div > button[aria-label]
   │        │  │  │        │        └─ div[data-code-block-content] > pre > code
   │        │  │  │        └─ div[data-turn-process-inline?] > div[data-variant="think"]…
   │        │  │  └─ div.flowItem[data-chat-flow-kind="user"]
   │        │  │     └─ div (userRow) [data-pending-steering?][data-submission-echo?][data-chat-steering-batch?]
   │        │  │        ├─ div (userStack)
   │        │  │        │  ├─ div[data-message-attachments]?
   │        │  │        │  └─ div[data-message-bubble][data-text-interaction-source?]  ← 用户气泡
   │        │  │        └─ div[data-clock="start"]
   │        │  │             ├─ span[class*="_timeStart"]
   │        │  │             └─ button[aria-label="复制"] …
   │        │  │  ├─ div.flowItem[data-chat-flow-kind="turn-tail"][data-turn-tail="N"]
   │        │  │  │    [data-actions-reveal="always|hover"]
   │        │  │  │  └─ div[data-clock="end"]
   │        │  │  │       ├─ button[aria-label="复制"] / 分支 / 用量
   │        │  │  │       └─ span.endInfo > [usageAction] + span[class*="_timeEnd"]
   │        │  │  └─ div.running[data-chat-running][data-holding?]     ← 运行状态行
   │        │  │       ├─ span[role=status][aria-live=polite]（视觉隐藏，文案=深度求索中）
   │        │  │       ├─ span.runningDivider
   │        │  │       └─ span.runningContent > RunningWhaleTail + TextShimmer.runningText
   │        │  └─ div[data-chat-turn-spacer][aria-hidden]
   │        └─ …（TurnNavigator / ChatAside 在 .frame 层，不在这棵树里）
   ├─ [data-composer-seat]                            .composerSeat（sticky）
   │  └─ [data-slot="conversation.composer.bar"] …    见 §3
   └─ …（HeroShell / WidthControls）
```

补充：
- `[data-chat-flow]` 上有 `[data-chat-motion]`（Turn 折叠动画期间）与 `[data-chat-following-tail]`（在 ChatView 根上）。
- 流项之间的纵向间距不是 gap，而是每行的 `--dsh-chat-flow-gap`（默认 4px；response 12px；turn-process 后 16px；steering 批首 44px）。
- 宿主把 slot 包成 `[data-slot="…"]` 的 display:contents 节点；宿主自己的 CSS 也用 `:is(.column, [data-slot="conversation.chat.flow"]) > …` 这种写法。

---

## 3. 输入框 DOM 树示意 + 推荐钩子

```
[data-slot="conversation.composer.bar"]           ConversationContent 渲染的 composer 槽
└─ div (InputBar .root)
   ├─ div[role=status]?                             notice（info 级提示）
   ├─ div[data-composer-card]                       .card   ← 推荐卡片钩子
   │  ├─ div[data-composer-overlay]                 overlayAnchor（slot conversation.input.overlay）
   │  ├─ div (accessory)?
   │  ├─ [data-slot="conversation.input.attachments"]?
   │  ├─ div[data-input-scroll]                     .scroll
   │  │  └─ div[data-composer-input]                contenteditable
   │  │       role=textbox aria-multiline=true contenteditable=true
   │  │       data-phase=plain|adjudicating|claimed|submitting|sending
   │  │       data-placeholder=… aria-label=… [aria-disabled?]
   │  ├─ div[data-composer-placeholder]             空草稿时的占位层
   │  └─ div (row)
   │     ├─ div (tools) [hidden]
   │     │  ├─ button[aria-label="添加文件或调用指令"][aria-haspopup=listbox]
   │     │  ├─ input[type=file][hidden][multiple]
   │     │  └─ div (modes) > [data-slot="conversation.input.permission"] + [...plan]
   │     ├─ div (trailing)
   │     │  ├─ [data-slot="conversation.input.right"] / [...model]
   │     │  ├─ [data-slot="conversation.input.activity"]
   │     │  ├─ button[aria-label="停止生成"]         （interruptible 时）
   │     │  └─ button.primary[aria-label][aria-busy][data-sending?]
   │     └─ …
   └─ div[data-composer-dock]
      ├─ [data-slot="conversation.composer.dock"] → span[data-composer-stat="activity|usage"]
      └─ ContextMeter（无稳定 data-*）
```

推荐钩子（从稳到脆）：
1. **卡片** `[data-composer-card]`；**编辑区** `[data-composer-input]`；**焦点态** `[data-composer-input]:focus` / `[data-composer-card]:focus-within`（推断：contenteditable 可聚焦）。
2. **发送/停止** 用 `[data-composer-card] button.primary`（class 哈希后缀 `_primary` 稳定）或 `[data-composer-card] button[data-sending]`。
   - 主按钮在运行中可能是「停止生成」（primaryStops）或「插话发送/排队发送」，停止按钮是另一个 `button[aria-label="停止生成"]`。
   - 若只想判「正在运行」，不要只看 aria-label，见 §4。
3. **是否空草稿**：`[data-composer-placeholder]` 存在 = 空（源码 showPlaceholder = draft=='' && attachments==0 && !claimActive）。
4. **placeholder 文案**：`[data-composer-input][data-placeholder]`（内容随状态：默认 / 计划 / steerQueue / 不可用）。
5. **聚焦态**：`:focus-within` 挂在 `[data-composer-card]` 上（推断，源码没有专门的 focus class）。

---

## 4. 状态 / 计时元素与判断 busy 的可行信号

### 4.1 运行状态行（「深度求索中，用时 1分58秒 ···」）

- 选择器：`[data-chat-running]`（div.running）；活跃态 `[data-chat-running]:not([data-holding])`。
- 结构（RunningStatus.tsx）：
  - 视觉隐藏的 `span[role="status"][aria-live="polite"][aria-atomic="true"]`，文案固定 `深度求索中`（t('chat.deepDiving')）。
  - `span.runningDivider`（0.5px 分隔线，靠相邻行决定 opacity）。
  - `span.runningContent` > `RunningWhaleTail` + `TextShimmer.runningText`，文案 `深度求索中，用时 {duration} ···`（t('chat.deepDivingFor')）。
  - `data-holding` 存在 = 会话已停但 Turn 未闭合，整行 `visibility:hidden` + `aria-hidden`（占位防抖）。
- 挂载条件（ChatFlow.tsx）：`running || holding`；`holding = !running && latestTurnOpen`。
- 实测：00:44 截图显示 `深度求索中，用时 31分43秒 …`，与源码一致。

### 4.2 计时

| 计时 | 选择器 | 说明 |
|---|---|---|
| 运行时长（实时） | `[data-chat-running] .runningText`（或 `[data-chat-running]` 文本） | 文案里的 duration；每秒更新；`font-variant-numeric: tabular-nums` 已由宿主写在 .runningText 上 |
| 本轮完成时长 | `button[data-turn-process]` 内 `span[class*="_durationNumber"]` | 只在 Turn 关闭后显示；`已完成，用时 X` / `已完成` / `已停止` / `本轮失败`；`durationNumber` 用 `--ds-font-family-code` + tabular-nums |
| 每条消息时间 | `[data-clock] span[class*="_timeStart"]`（用户）/ `span[class*="_timeEnd"]`（助手 Turn 尾） | formatMessageClock：今天显示 `HH:mm`，昨天/更早显示日期（推断自 message-chrome.ts 调用） |
| 会话统计 | `[data-composer-stat="activity"]` / `[data-composer-stat="usage"]` | 轮数/步数/速度、token/缓存命中；非计时器 |
| 思考块时间 | 无 | 0.3.0-rc.2 的 ReasoningRow 没有时间显示（只有 data-state / data-streaming） |

### 4.3 busy / 运行态判断（按可靠度排序）

1. **`document.querySelector('[data-chat-running]:not([data-holding])')`** — 最直接：会话在运行（`running`）。holding 时不显示（false）。【源码 + 实测】
2. **`document.querySelector('[data-chat-flow] [data-state="running"]')`** — 覆盖：ReasoningRow（data-state=running）、ToolRow（running/preparing）、CommandStatusRow、bash-sample。**不覆盖**纯正文流式（AssistantMarkdown 只有 `data-streaming`，没有 data-state）。【源码】
3. **`document.querySelector('[data-chat-flow] [data-streaming]')`** — 助手正文流式中；注意 ReasoningRow 的摘要 span 也有 `data-streaming`。【源码】
4. **停止按钮存在**：`[data-composer-card] button[aria-label="停止生成"]`（interruptible 分支）或主按钮 aria-label 变成「停止生成」（primaryStops 分支）。**源码**：两条 Stop 路径并存，判断时应两者都看。
5. **主按钮 `aria-busy="true"` / `[data-sending]`** — 仅表示「正在发送消息」（input.phase === 'sending'），不是模型运行态。
6. **`[data-composer-input][data-phase]`** — `adjudicating|submitting|sending` 是提交/发送中的阶段；`plain` 空闲。
7. **`[data-chat-following-tail]`** — 滚动是否贴底，不是 busy。
8. **`[data-chat-history="loading|processing"]`** — 加载更早历史中。

建议（给 35-busy.js 一类模块）：
```js
const busy = !!document.querySelector('[data-chat-running]:not([data-holding])')
  || !!document.querySelector('[data-chat-flow] [data-state="running"]')
  || !!document.querySelector('[data-chat-flow] [data-streaming]')
  || !!document.querySelector('[data-composer-card] button[aria-label="停止生成"]');
```
（最后一条可省：Stop 按钮出现时 1 已经成立。）

---

## 5. CSS 变量消费表

宿主有三层变量（详见 research/SKIN-KB.md）：静态色板 `--dsw-static-*`（240 token 里的一部分）、语义 token `--dsw-alias-*` / `--dsw-specific-*`、宿主自有 `--dsh-*`。
下表是「这些元素实际消费哪些变量」（读自 0.3.0-rc.2 的 *.module.css）：

| 元素 | 直接消费的变量（源码） |
|---|---|
| 会话列 `[data-chat-flow]` | `--dsh-chat-content-width`（max-width）、`--dsh-composer-side-clearance`（padding） |
| 流项间距 | `--dsh-chat-flow-gap`（默认 4px，response 12px，turn-process 后 16px，steering 44px） |
| 用户气泡 `[data-message-bubble]` | `--dsw-specific-bubble`（bg）、`--dsw-radius-xl`、`--dsh-content-font-size`、`--dsh-content-font-delta`、`--dsw-alias-label-primary` |
| 用户行 / 附件 | `--dsw-alias-border-l2`、`--dsw-radius-lg`、`--dsw-specific-input-major`、`--dsh-content-font-size-secondary`、`--dsw-alias-label-primary/secondary/tertiary` |
| 助手正文（AssistantMarkdown .root） | `--dsh-content-font-size`、`--dsh-content-font-delta`、`--dsw-alias-label-primary`；body gap `--dsh-assistant-block-gap`（16px；reasoning 组 4px） |
| 思考块（ReasoningRow） | `--dsh-content-font-size-secondary`、`--dsh-content-font-delta`、`--dsh-content-font-delta-secondary`、`--dsw-alias-label-tertiary/secondary`、`--dsw-alias-label-caption`、`--dsw-alias-bg-base`（sticky 头） |
| 折叠行（DisclosureRow） | `--dsh-content-font-size-secondary`、`--dsh-content-font-delta`、`--dsw-alias-label-tertiary`（hover: `--dsw-alias-label-secondary`） |
| 工具块（ToolRow） | `--dsh-content-font-size-secondary`、`--dsh-content-font-delta`、`--dsw-alias-label-tertiary/secondary`、`--dsw-alias-label-caption`、`--dsw-alias-border-l1/l2`、`--dsw-alias-markdown-code-block`、`--dsw-alias-state-error/success/warn`、`--dsw-radius-sm/lg` |
| 过程组头（ChatGroupSeat） | `--dsh-content-font-size`、`--dsh-content-font-delta`、`--dsw-alias-label-tertiary/secondary` |
| 本轮过程按钮（TurnProcessNodeView） | `--dsh-content-font-delta`、`--dsw-alias-border-l2`、`--dsw-alias-label-tertiary/secondary`、`--ds-font-family-code`（数字） |
| 代码块（CodeBlock） | `--dsw-alias-markdown-code-block`（底）、`--dsw-alias-markdown-code-block-banner`（头）、`--dsw-alias-label-primary/secondary/tertiary`、`--dsw-font-markdown-code-block`、`--ds-font-family-code`、`--dsw-radius-lg`、`--dsl-code-block-*`（组件内部变量，可被覆盖） |
| 代码卡（CodeCard） | 同上 + `--dsw-alias-interactive-bg-hover`、`--dsw-alias-state-business-primary`、`--dsw-focus-ring-color` |
| 运行状态行（.running） | `--dsw-alias-label-deep-diving`（字色）、`--dsw-alias-label-deep-diving-shimmer`（shimmer）、`--dsh-content-font-size`、`--dsh-content-font-delta`、`--dsw-alias-border-l1/l2`（分隔线） |
| 消息动作行（MessageIconActions） | `--dsh-content-font-size-secondary`、`--dsh-content-font-delta`、`--dsw-alias-label-tertiary/secondary`、`--dsw-alias-interactive-bg-hover`、`--dsw-radius-sm` |
| 输入框卡片（InputBar .card） | `--dsw-specific-input-major`（bg）、`--dsw-radius-panel`、`--dsw-elevation-soft`、`--dsw-alias-border-l2/l4`、`--dsh-composer-card-max-width`、`--dsh-composer-side-clearance`、`--dsh-content-font-size`、`--dsh-content-font-delta`、`--dsw-alias-label-primary/secondary/tertiary/caption`、`--dsw-alias-button-info-fill/hover`、`--dsw-alias-interactive-bg-hover(-solid)`、`--dsw-alias-state-business-primary`、`--dsw-specific-selector` |
| 输入编辑区 | `--dsh-composer-text-max-height`（14 行上限）、`--dsh-content-font-size`、`--dsh-content-font-delta`、`--dsw-alias-label-primary`、`--dsw-alias-label-tertiary`（占位） |
| 输入框 dock / 状态胶囊 | `--dsh-content-font-size-secondary`、`--dsw-alias-label-secondary/tertiary`、`--dsw-alias-interactive-bg-hover`、`--dsw-alias-separator-primary`、`--dsw-radius-sm` |
| 会话列宽 | `--dsh-chat-content-width` / `--dsh-chat-content-width-resolved`、`--dsh-composer-card-max-width = 列宽 + 32px` |
| 滚动条 | `--dsh-scrollbar-thumb`、`--dsh-scrollbar-thumb-hover`、`--dsh-scrollbar-width`（5px） |
| 选中文本 | `--dsw-alias-bg-document-selection` |
| 全局字号轴 | `--dsh-content-font-size`（ThemePresenter 写在 root，`--dsh-content-font-delta`、`--dsh-content-font-size-secondary` 自动派生） |

关键派生（theme/src/styles/gradient-shadow-text.css）：
```css
--dsh-content-font-delta: calc(var(--dsh-content-font-size, 14px) - 14px);
--dsh-content-font-size-secondary: min(calc(var(--dsh-content-font-size, 14px) - 1px), max(13px, calc(var(--dsh-content-font-size, 14px) - 2px)));
--dsh-content-font-delta-secondary: calc(var(--dsh-content-font-size-secondary) - 13px);
```
→ 只改 `--dsh-content-font-size` 一处，正文/次级/行高全部联动；插件自己的 `--dcui-body-fs` 是另一条线。

实测（.state/diag.json 的 `computed`，读自 body）：`--dcui-accent=rgb(59,130,246)`、`--dsw-static-neutral-500=#7f8287`、`--dsw-static-blue-500=#3b82f6`、`--dcui-body-fs=18px`、`--dcui-leading-normal=1.8`、`--dcui-code-fs=15px`、`--dcui-bubble-radius=24px`、`--dcui-lane-max=960px`。

---

## 6. 哈希前缀对照（0.3.0-rc.2，实测）

宿主 CSS Modules 的类名 = `<hash>_<local>`。hash 每次构建变，local 后缀稳定。0.3.0-rc.2 的 live diag 与打包 JS 里的映射：

| 前缀 | 所属模块 | 观测到的类 |
|---|---|---|
| `V4vHZW_` | dsh-client-ui-chat `ChatView.module.css` | flowItem, older, column, frame, running… |
| `BE0jCW_` | dsh-client-ui-chat `ChatGroupSeat.module.css` | root, title, leading, activityIcon, chevron, body, expandedBody, content |
| `hE4tRW_` | dsh-client-ui-chat `TurnProcessNodeView.module.css` | root, label, durationNumber, chevron |
| `_0KdI3W_` | dsh-client-ui-primitives `TextShimmer.module.css` | root, content, text, decoration… |
| `GRgSLq_` | dsh-client-ui-conversation `InputBar.module.css` | card, overlayAnchor, add, primary… |

历史（v2.13.0，仅兜底，不要硬编码）：`_1KfHza_timeStart/actions/action`（MessageIconActions）、`LOmM4q_userRow`（MessageItem）、`_0b_jRq_bubble`、`cVfUIq_actions`（TurnTail）、`mP3x-q_overlayLayer`、`wtg9ga_*`（Sidebar）。

**结论：优先 data-* / 结构 / 字面量类（`md-code-block`、`md-table-wide`）；`[class*="_后缀"]` 只做兜底，且要限定在 `[data-chat-flow]` / `[data-composer-card]` 内。**

⚠ 现有 `assets/css/85-host-content.css` 用 `[data-chat-flow] [class*="_title"]` 等：0.3.0-rc.2 里 `_title` 同时命中 DisclosureRow / ChatGroupSeat / ToolRow 的标题，`_leading` / `_chevron` 亦然。要更精准请改用 `[data-variant="think"]`、`[data-chat-flow-kind="tool-call"]`、`[data-step-process]` 等钩子。

---

## 7. 未知与待验证项

1. **live DOM 全文没拿到**。Windows MCP `Snapshot(use_dom=true, use_ui_tree=true)` 对 Electron 窗口只返回 `UI Tree: desktop`；`Scrape(url=…, use_dom=true)` 返回 `No DOM information found`；`Invoke-WebRequest http://127.0.0.1:53080/` 返回 401。live 证据只有 `.state/diag.json` 的 flow（18 个元素）与截图。→ 其余选择器均为源码级，建议在插件诊断里补一次 `querySelectorAll` 断言。
2. **`[data-slot]` 锚点**在 live DOM 未逐条确认。源码中 host 自身 CSS 使用 `[data-slot='conversation.session']`（ConversationRoot.module.css:715-716），既有插件也一直在用 `[data-slot="conversation.chat.flow"]` → 应当存在，但仍属待验证。
3. **`_timeStart` / `_timeEnd` 前缀**在 0.3.0-rc.2 未实测（diag 未采集）；data-clock 属性已确认。
4. **`[data-chat-flow]` 嵌套**：ChatGroupSeat 的 `[data-step-process-content]` 也带 `data-chat-flow`。现有 `41-geometry.js` 用 `document.querySelector('[data-chat-flow]')` 仍命中最外层（DOM 顺序），但 CSS 后代规则会同时命中组内。
5. **思考块 vs 过程组**：0.3.0-rc.2 的「思考」有两种形态——独立的 `[data-variant="think"]` 行，以及被收进 `[data-step-process]` 过程组里的 reasoning 子行。任务书说的 `BE0jCW_*` 是后者（过程组头）。
6. **代码块 banner 文案**：`CodeToolbar` 的 aria-label 是本地化 t('copy')/t('copied')/t('codeBlock.wrap')/t('codeBlock.unwrap')；`codeBlock.title` 等文案在 common locale（未逐字确认中文值）。
7. **`data-phase` 取值**：源码为 `plain | adjudicating | claimed | submitting | sending`（contract/input.ts:332），无 input 时 DraftEditor 传 `inert`。
8. **v2.13.0 历史类名**（LOmM4q_userRow 等）在 0.3.0-rc.2 是否还存在未验证；建议一律不依赖。
9. **`[data-testid="todo-panel"]`**（TodoPanel.tsx 的 aria-label）在 0.3.0-rc.2 源码里仍有 `data-testid` 用法；本次未展开核对 Todo 面板 DOM。
10. **`data-composer-stat` 胶囊的 dialog** 是 `createPortal(..., document.body)`，不在 `[data-composer-dock]` 内；定位 dialog 用 `[role="dialog"][aria-label]`（源码）。

---

## 8. 证据索引

| 结论 | 来源 |
|---|---|
| 会话流 / 流项 / 数据属性 | `app.asar/dsh/node_modules/@deepseek-ai/dsh-client-ui-chat/src/client/chat/ChatView.tsx`、`ChatNodeSeat.tsx`、`ChatFlow.tsx` |
| 用户气泡 | `.../dsh-client-ui-chat/src/client/chat/UserContent.tsx`、`MessageItem.tsx`；`.../dsh-client-ui-primitives/src/client/UserMessageBubble.module.css` |
| 思考块 | `.../chat/ReasoningRow.tsx`；`.../dsh-client-ui-primitives/src/client/DisclosureRow.tsx` |
| 工具块 | `.../dsh-client-ui-tool/src/client/tool/components/ToolRow.tsx`、`ToolCallTree.tsx`、`models/tool-call-model.ts` |
| 过程组 / 本轮过程 | `.../chat/ChatGroupSeat.tsx`、`TurnProcessNodeView.tsx` |
| 运行状态 | `.../chat/RunningStatus.tsx`、`ChatFlow.tsx`、`ChatView.module.css` |
| 输入框 | `.../dsh-client-ui-conversation/src/client/skeleton/InputBar.tsx`、`input/editor/DraftEditor.tsx`、`ComposerContentEditable.tsx`、`contract/input.ts` |
| 统计胶囊 | `.../chat/StatsPills.tsx` |
| 代码块 | `.../dsh-client-ui-primitives/src/client/markdown/CodeBlock.tsx`、`CodeToolbar.tsx`、`FenceBlocks.tsx` |
| 全局框架 | `.../dsh-client-ui-layout/src/client/AppFrame.tsx`、`.../dsh-client-ui-conversation/src/client/skeleton/ConversationContent.tsx`、`ConversationHeader.tsx` |
| 变量 | `.../dsh-client-ui-theme/src/styles/*.css`、`verification/host-tokens.css`（240 token）、`verification/host-base.css` |
| live 证据 | `work/dsh-cursor-ng/.state/diag.json`（00:29）、`work/tmp/dom-audit-live.png`（00:44） |
| 历史对照 | `work/dsh-cursor/research/DSH-DOM-MAP-v2.24.0.md` |

---

*审计者：dom-audit（前端审计员）。写权限仅限本文件。*
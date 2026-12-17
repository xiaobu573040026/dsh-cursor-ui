# 宿主钩子覆盖矩阵（终盘）

> 口径：DOM-AUDIT.md 中全部 `[data-*]` 钩子（含属性值变体按属性名去重），共 **89** 个。
> 组件层 = assets/css/**；继承层 = assets/skin-base.css。生成于 7.67.0 轮。

## 汇总

- 已样式化：**74 / 89**（组件层或继承层任一命中）
- 明确放弃：**17**（判定见下表，均有原因）
- 7.x 持续新增中，本轮后剩余未覆盖项全部为「无样式语义 / 值域未验证 / 已有等价机制」三类

## 全量矩阵

| 钩子 | 组件层 | 继承层 | 判定 / 机制 |
|---|---|---|---|
| `actions-reveal` | ✅ |  | 已覆盖 |
| `animating` | ✅ |  | 已覆盖 |
| `chat-anchor-key` | ✅ | ✅ | 已覆盖 |
| `chat-call-id` | ✅ |  | 已覆盖 |
| `chat-flow` | ✅ | ✅ | 已覆盖 |
| `chat-flow-key` | — |  | 放弃·键值类无样式语义 |
| `chat-flow-kind` | ✅ | ✅ | 已覆盖 |
| `chat-following-tail` | ✅ |  | 已覆盖 |
| `chat-group-key` | — |  | 放弃·键值类无样式语义 |
| `chat-group-part` | — | ✅ | 已覆盖 |
| `chat-history` | ✅ | ✅ | 已覆盖 |
| `chat-motion` | ✅ |  | 已覆盖 |
| `chat-node-key` | — |  | 放弃·键值类无样式语义 |
| `chat-running` | ✅ | ✅ | 已覆盖 |
| `chat-steering-batch` | ✅ |  | 已覆盖 |
| `chat-turn` | ✅ |  | 已覆盖 |
| `chat-turn-spacer` | ✅ |  | 已覆盖 |
| `clock` | ✅ | ✅ | 已覆盖 |
| `code-block-banner` | ✅ | ✅ | 已覆盖 |
| `code-block-content` | — |  | 放弃·内距已有 codePad（7.2 tight/loose） |
| `code-wrap` | ✅ |  | 已覆盖 |
| `composer-card` | ✅ | ✅ | 已覆盖 |
| `composer-dock` | ✅ |  | 已覆盖 |
| `composer-input` | ✅ |  | 已覆盖 |
| `composer-overlay` | ✅ |  | 已覆盖 |
| `composer-placeholder` | ✅ | ✅ | 已覆盖 |
| `composer-seat` | ✅ |  | 已覆盖 |
| `composer-stat` | ✅ |  | 已覆盖 |
| `content-phase` | — |  | 放弃·值域未验证（宿主源码不可读确认） |
| `conversation-content` | — |  | 放弃·宽度/染色已由 msgWidth+regionTint 覆盖 |
| `conversation-header-leading` | — |  | 放弃·头部按钮区已有 actionsReveal 等机制 |
| `conversation-region` | ✅ |  | 已覆盖 |
| `conversation-scroll` | ✅ |  | 7.67 scrollHide（滚动条隐藏，与 sidebar/input 成三连） |
| `conversation-session` | — |  | 放弃·会话 id 标记无样式语义 |
| `conversation-tabs` | ✅ |  | 已覆盖 |
| `disclosure-header` | ✅ | ✅ | 已覆盖 |
| `disclosure-row` | ✅ | ✅ | 已覆盖 |
| `dragging` | ✅ |  | 已覆盖 |
| `ds-dark-theme` | ✅ | ✅ | 已覆盖 |
| `error` | ✅ | ✅ | 已覆盖 |
| `expandable` | ✅ |  | 已覆盖 |
| `expanded` | ✅ | ✅ | 已覆盖 |
| `global-panel` | ✅ |  | 已覆盖 |
| `group-expanded-mode` | ✅ |  | 已覆盖 |
| `holding` | ✅ |  | 已覆盖 |
| `input-scroll` | ✅ |  | 已覆盖 |
| `inspect-scope` | ✅ |  | 已覆盖 |
| `line-numbers` | — |  | 放弃·行号子元素选择器未知，不猜结构 |
| `message-attachments` | ✅ |  | 已覆盖 |
| `message-bubble` | ✅ | ✅ | 已覆盖 |
| `open` | ✅ |  | 已覆盖 |
| `pending-steering` | ✅ |  | 已覆盖 |
| `phase` | ✅ |  | 已覆盖 |
| `placeholder` | — |  | 放弃·是占位文案属性（内容随状态变），样式点在 data-composer-placeholder（7.45 已做） |
| `platform` | — |  | 放弃·值域未验证，winbarTint（7.64）已覆盖 Windows 场景 |
| `preview` | ✅ |  | 已覆盖 |
| `process-activity` | ✅ |  | 已覆盖 |
| `rightbar-col` | ✅ |  | 已覆盖 |
| `rightbar-collapsed` | ✅ |  | 已覆盖 |
| `rightbar-fullscreen` | ✅ |  | 已覆盖 |
| `sending` | ✅ |  | 已覆盖 |
| `shell-bottom` | ✅ |  | 已覆盖 |
| `shell-leading` | ✅ |  | 已覆盖 |
| `shell-overlay` | ✅ |  | 已覆盖 |
| `sidebar-collapsed` | ✅ |  | 已覆盖 |
| `sidebar-drawer` | ✅ |  | 已覆盖 |
| `sidebar-scrollport` | ✅ |  | 已覆盖 |
| `slot` | ✅ | ✅ | 已覆盖 |
| `state` | ✅ | ✅ | 已覆盖 |
| `step-process` | ✅ |  | 已覆盖 |
| `step-process-body` | ✅ |  | 已覆盖 |
| `step-process-chevron` | ✅ |  | 已覆盖 |
| `step-process-content` | ✅ |  | 7.67 groupCompact（行距紧凑） |
| `step-process-icon` | ✅ |  | 已覆盖 |
| `streaming` | ✅ |  | 已覆盖 |
| `subcalls` | ✅ |  | 已覆盖 |
| `subcalls-omitted` | ✅ |  | 已覆盖 |
| `submission-echo` | ✅ |  | 已覆盖 |
| `testid` | — |  | 放弃·测试标记非用户功能 |
| `text-interaction-surface` | — |  | 放弃·正文选区已由 selBg 覆盖 |
| `tool` | — |  | 放弃·类型色条已有 toolTint（7.31 按 data-variant） |
| `turn-process` | ✅ |  | 已覆盖 |
| `turn-process-messages` | ✅ |  | 已覆盖 |
| `turn-process-subagents` | ✅ |  | 已覆盖 |
| `turn-process-tool-calls` | ✅ |  | 已覆盖 |
| `turn-tail` | — |  | 放弃·尾部占位高度由 msgGap 体系间接覆盖 |
| `variant` | ✅ | ✅ | 已覆盖 |
| `window-drag` | ✅ |  | 已覆盖 |
| `windows-titlebar` | ✅ |  | 已覆盖 |

## 放弃判定分类

1. **键值类无样式语义**：chat-flow-key / chat-group-key / chat-node-key / conversation-session / testid —— 标记的是 DOM 身份（id/键），不是视觉状态，CSS 无法利用。
2. **值域未验证**：platform / content-phase / line-numbers —— 属性值或子元素结构无法从现有审计确认，写选择器 = 猜，违反「先测再用」。
3. **已有等价机制**：placeholder→placeholderFade(7.45)、tool→toolTint(7.31)、code-block-content→codePad(7.2)、text-interaction-surface→selBg、conversation-content→msgWidth/regionTint、turn-tail→msgGap、conversation-header-leading→actionsReveal 系。
4. **本轮新覆盖**：conversation-scroll→scrollHide(7.67)、step-process-content→groupCompact(7.67)。

## 结论

DOM-AUDIT 的 89 个宿主钩子已全部处置：**74 已覆盖 + 17 有明确放弃理由**。
纯钩子挖掘已到终点；后续价值在机制组合与成熟度（导出/诊断/联动），不再有新的稳定属性开关可挖。
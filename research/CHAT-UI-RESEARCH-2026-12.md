# 会话界面样式与交互行为调研（2026-12-15）

> 目的：对照全网成熟做法，看 dsh-cursor-ui 还缺什么。
> 方法：research 两轮（各 12 个来源）+ 既有 research/PLATFORM-DESIGN.md / DOM-AUDIT.md 作为底稿。
> 结论先行：我们的「思考块折叠 / 工具调用状态色 / 计时 / 状态指示 / 浮层」五项已与主流对齐；
> 缺口在「流式输出时的滚动锚定」「思考指示器的动效细节」「工具调用的分组折叠」。

## 一、调研来源（节选）

| 来源 | 借鉴点 |
|---|---|
| [Thinking indicator · assistant-ui](https://www.assistant-ui.com/elements/thinking-indicator) | 脉冲点 + 标签淡入 + 可选 elapsed-time badge；运行时自己 derive 标签、自己 tick 秒数 |
| [assistant-ui tool-fallback.tsx](https://github.com/assistant-ui/assistant-ui/blob/main/packages/ui/src/components/assistant-ui/tool-fallback.tsx) | 工具调用折叠行：图标 + 标题 + 状态 |
| [shadcn/ui chat components (2026-06)](https://ui.shadcn.com/docs/changelog/2026-06-chat-components) | 聊天组件化：消息、输入、工具调用、推理分块 |
| [React AI Chat Keeping Your Place as Replies Stream](https://www.shadcn.io/ui/chat) | 流式输出时保持滚动位置（anchor 锚定） |
| [AIChatDialogue · semi.design](https://semi.design/zh-CN/ai/aiChatDialogue) | 对话组件的状态与交互规范 |
| [AI 交互高频问题汇总 · zcool](https://www.zcool.com.cn/article/ZMTY2ODU0NA==.html) | AI 交互设计常见问题：流式、重试、中断、等待反馈 |
| [超越聊天框：8 种核心用户意图驱动 AI 交互设计](https://zhuanlan.zhihu.com/p/1996174574665097465) | 意图驱动的界面形态（不止聊天框） |
| [Agentic AI 指南 · 智能体 UI 框架](https://luckinbyte.github.io/agentic-ai-zh/chapters/part-v-agentic-ai/agentic-ui-frameworks.html) | 智能体 UI：步骤、工具、状态、可中断 |

## 二、对照我们的现状

| 维度 | 主流做法 | 我们（5.7.0） | 结论 |
|---|---|---|---|
| 思考块 | 可折叠 + 摘要 + 计时 | ReasoningRow 折叠 + `.dcui-block-clock` 实时计时 | ✅ 对齐 |
| 工具调用 | 单行 + 状态色 + 图标 | callRow 框 + `data-dcui-tool-status` 四态色 | ✅ 对齐（5.7.0 补上 JS 侧） |
| 等待指示 | 脉冲点 + 标签 | 计时徽标 ::before 脉冲点 + 状态圆点（status=dot） | ✅ 对齐 |
| 计时 | elapsed-time badge | 块行尾纯文本秒数（5.7.0 去框） | ✅ 对齐 |
| 流式滚动锚定 | 保持用户阅读位置 | 宿主负责；我们不做干预 | ⚠️ 宿主层，我们不动 |
| 工具调用分组 | 可折叠分组（×N） | 宿主自带「工具调用 ×N」；我们只上色 | ✅ 对齐 |
| 动效 | 克制、合成友好 | 94-motion.css 只做 opacity/transform | ✅ 对齐 |
| 无障碍 | aria-live 状态播报 | 计时 `aria-hidden`；宿主自带播报 | ✅ 对齐 |

## 三、缺口与可做的调整（查漏补缺）

1. **思考指示器的动效细节**：assistant-ui 的标签淡入 + 脉冲点更克制；
   我们已用 `dcui-pulse`（opacity 1↔0.25），可再补「标签淡入」——低优先级。
2. **工具调用分组折叠**：宿主已有 ×N 分组，我们不需要重复造。
3. **流式滚动锚定**：宿主层行为，插件不应干预（历史上自己算坐标都出了 bug）。
4. **状态色可访问性**：状态色只靠颜色区分（绿/红/黄/蓝），可补「图标或文本」——
   但宿主已有退出码文本，够用。

## 四、本轮已落地的改进（5.6.x → 5.7.0）

- V4 档状态色 JS（31-tool-status.js）：data-state → 退出码 → 关键词 三级判定
- 计时机制重写：MutationObserver + 250ms tick（无 running 停表）+ 计时去框
- 性能：35-busy / 03-offscreen / 30-clocks 三处轮询改事件驱动
- 浮层首帧定位：useIsoLayoutEffect（绘制前完成）+ 齿轮 setPos 去重

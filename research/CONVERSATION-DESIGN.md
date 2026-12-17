# 会话层设计规范（5.2.0 草案）

> 本文是 dsh-cursor-ui 5.2.0「双层皮肤」的实现蓝图。
> 上游：research/PLATFORM-DESIGN.md（平台设计语言）、research/DOM-AUDIT.md（宿主选择器）。

## 1. 双层架构

```
assets/css/
  00-tokens.css                       共享契约（全局 + 会话都用）
  global/                             全局皮肤：整个 DSH 界面
    05-theme-global.css               （生成）四套 static 色板 + alias 表面/文字/边框
    10-chip.css 20-popover.css 30-controls.css 40-list.css 50-clock.css 70-overlay.css
  conversation/                       会话样式：消息流 + 输入区 + 机制
    05-theme-conversation.css         （生成）形状/排版变量 + 数值档位
    60-content.css 80-theme-decor.css 85-host-content.css 90-compose.css
    91-composer.css 92-status.css 93-timer.css 94-motion.css   （新增）
```

全局皮肤 = 宿主整个界面的色彩、表面、边框、浮层。
会话样式 = 会话页独有的：消息流、思考块、工具块、代码块、输入框、状态、计时、动效。

## 2. 新增维度（设置面板「会话机制」组）

| key | 属性 | 档位 | 语义 |
|---|---|---|---|
| composer | data-dcui-composer | normal / outline / glow | 输入框形态：标准 / 描边 / 光晕 |
| status | data-dcui-status | normal / dot / bar | 状态表达：标准 / 脉冲圆点 / 进度条 |
| timer | data-dcui-timer | normal / mono / pill | 计时徽标：标准 / 等宽 / 胶囊 |
| fx | data-dcui-fx | normal / rich | 动效强度：标准 / 丰富（总开关仍是 motion） |

与既有约定一致：normal 档不写属性（removeAttribute），只有用户显式选择才写。

## 3. 机制

### 3.1 运行态检测（data-dcui-busy）

宿主在会话流里用 `[data-state="running"]` 标记正在进行的块（30-clocks.js 已依赖它）。
新模块 `35-busy.js`：MutationObserver + 1s 兜底，检测 `[data-chat-flow] [data-state="running"]` 是否存在，
把 `html[data-dcui-busy="1"]` 置位/清除（幂等写入，不反复 setAttribute）。

CSS 用途：
- 运行态才出现的状态圆点/进度条（`html[data-dcui-busy="1"]`）
- 流式消息进入动画只在运行态启用，避免首屏整列一起淡入
- 输入框运行态强调（glow 档）

### 3.2 进入动效

```css
@keyframes dcui-enter { from { opacity: 0; transform: translateY(4px); } }
html[data-dcui-busy="1"] [data-chat-flow] > * { animation: dcui-enter 160ms ease-out; }
```

### 3.3 无障碍

`@media (prefers-reduced-motion: reduce)` 下全部动画归零；`data-dcui-motion="off"` 同效。

## 4. 模板签名（会话层）

| 模板 | 输入框 | 状态 | 计时 | 代码块 | 动效 |
|---|---|---|---|---|---|
| Cursor | 12px 圆角，聚焦蓝色 ring | 脉冲圆点 | 等宽 tabular | 文件标签式头部、1px 边框 | 快 120ms，精准缓动 |
| Codex | 6px 直角、等宽字体、`$` 提示符 | 终端光标 `▌` | `[00:07]` 方括号 | flat 贴边、无圆角 | 极简 linear |
| Claude | 16px 大圆角、暖色表面 | 斜体衬线 | 暖灰数字 | 12px 圆角暖灰 | 慢 260ms ease-out |
| Gemini | 胶囊/20px、渐变描边 | 渐变 shimmer | 胶囊芯片 | 14px 圆角、顶部渐变线 | shimmer 2s |

## 5. 约束

- 只改 CSS / 现有 client 模块，不动宿主 DOM 结构。
- 宿主类名用 `[class*="_后缀"]` 匹配（哈希前缀会变）。
- 所有规则挂在 `[data-chat-flow]` / composer 容器下，避免误伤全局。
- 新增 token 必须有默认值并写进 DESIGN-SYSTEM.md（verify-design 会查）。
- 新 DEFAULTS 键必须 project() 且有 CSS 规则（verify-settings 会查）。

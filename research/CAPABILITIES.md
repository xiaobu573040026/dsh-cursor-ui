# 能力清单（CAPABILITIES · 6.5.0）

> 把插件目前支持的东西一次列全。逐项对应实现位置，方便「查漏补缺」时对照。

## 一、设置面板（齿轮 → 插件设置）

| 分组 | 设置项 | 档位 | 投影属性 | 实现 |
|---|---|---|---|---|
| 模板 | 整体风格 | 预设自定义 / Cursor / Codex / Claude / Gemini | `data-dcui-theme`（default 时移除） | 23-settings.js · 05-theme-*.css · 80-theme-decor.css |
| 全局皮肤 | 浮层阴影 | 无 / 标准 / 重 | `data-dcui-shadow` | 20-popover.css |
| 全局皮肤 | 字体 | 无衬线 / 标准 / 衬线 / 等宽 | `data-dcui-font` | 05-theme-global.css |
| 会话样式 | 正文字号 | 小 / 标准 / 大 | `data-dcui-body` | 05-theme-conversation.css |
| 会话样式 | 行高 | 紧凑 / 标准 / 宽松 | `data-dcui-leading` | 同上 |
| 会话样式 | 代码字号 | 小 / 标准 / 大 | `data-dcui-code` | 同上 |
| 会话样式 | 气泡圆角 | 小 / 中 / 胶囊 | `data-dcui-bubble` | 同上 |
| 会话样式 | 对话宽度 | 窄 / 标准 / 宽 | `data-dcui-lane` | 同上 |
| 会话样式 | 消息间距 | 紧凑 / 标准 / 宽松 | `data-dcui-msg` | 同上 |
| 会话样式 | 代码块 | 填充 / 标准 / 描边 / 贴边 | `data-dcui-code-style` | 90-compose.css |
| 会话样式 | 气泡 | 填充 / 标准 / 描边 / 无框 | `data-dcui-bubble-style` | 90-compose.css |
| 会话机制 | 输入框 | 标准 / 描边 / 光晕 | `data-dcui-composer` | 91-composer.css |
| 会话机制 | 状态指示 | 标准 / 圆点 / 进度条 | `data-dcui-status` | 92-status.css |
| 会话机制 | 计时 | 标准 / 等宽 / 胶囊 | `data-dcui-timer` | 93-timer.css |
| 会话机制 | 动效强度 | 标准 / 丰富 | `data-dcui-fx` | 94-motion.css |
| 会话机制 | 动效 | 开 / 关 | `data-dcui-motion` | 94-motion.css |
| 字体与配色 | 会话背景 | 标准 / 纸白 / 浅灰蓝 | `data-dcui-bg` | 90-compose.css |
| 字体与配色 | 正文颜色 | 标准 / 墨黑 / 柔灰 | `data-dcui-ink` | 90-compose.css |
| 字体与配色 | 用户气泡背景 | 标准 / 淡蓝 / 实心蓝 | `data-dcui-user-bg` | 90-compose.css |
| 字体与配色 | 用户气泡文字 | 标准 / 墨黑 / 白 | `data-dcui-user-ink` | 90-compose.css |
| 字体与配色 | 用户气泡字号 | 小 / 标准 / 大 | `data-dcui-user-fs` | 90-compose.css |
| 字体与配色 | 用户气泡字体 | 标准 / 衬线 / 等宽 | `data-dcui-user-font` | 90-compose.css |
| 字体与配色 | 文字对比度 | 标准 / 清晰 | `data-dcui-contrast` | 90-compose.css |
| 细节与美化 | 强调色 | 标准 / 紫 / 绿 / 琥珀 / 玫红 | `data-dcui-accent` | skin-base.css |
| 细节与美化 | 链接样式 | 标准 / 无下划线 / 加粗 | `data-dcui-link` | skin-base.css |
| 细节与美化 | 表格样式 | 标准 / 网格 / 无斑马 | `data-dcui-table` | skin-base.css |
| 细节与美化 | 标题字号 | 小 / 标准 / 大 | `data-dcui-title` | skin-base.css |
| 细节与美化 | 气泡宽度 | 窄 / 标准 / 宽 | `data-dcui-bubble-max` | skin-base.css |
| 细节与美化 | 代码换行 | 关 / 开 | `data-dcui-code-wrap` | skin-base.css |
| 细节与美化 | 选区色 | 标准 / 强调色 | `data-dcui-selection` | skin-base.css |
| 细节与美化 | 滚动条 | 标准 / 细 / 隐藏 | `data-dcui-scrollbar` | skin-base.css |
| 排版细节 | 圆角 | 小 / 标准 / 大 / 特大 | `data-dcui-radius` | skin-base.css |
| 排版细节 | 引用块 | 标准 / 无框 / 色条 / 填底 | `data-dcui-quote` | skin-base.css |
| 排版细节 | 表头 | 标准 / 着色 / 粗线 | `data-dcui-thead` | skin-base.css |
| 排版细节 | 列表标记 | 标准 / 空心圆 / 箭头 | `data-dcui-marker` | skin-base.css |
| 排版细节 | 粗体 | 标准 / 高亮 / 下划线 | `data-dcui-emph` | skin-base.css |
| 排版细节 | 代码最大高度 | 不限 / 420 / 640 | `data-dcui-code-max` | skin-base.css |
| 排版细节 | 隐藏计时 | 关 / 开 | `data-dcui-hide-clock` | skin-base.css |
| 排版细节 | 隐藏状态条 | 关 / 开 | `data-dcui-hide-status` | skin-base.css |
| 高级 | 自定义 CSS | 文本（≤12000 字） | `<style data-dcui-custom-css>` 注入 | 02-storage.js + 22-advanced.js |
| 高级 | 字体名 | 文本（任意字体名） | `data-dcui-font-name` + `--dcui-font-custom` | 02-storage.js + 22-advanced.js |
| 文字微调 | 字间距 | 紧 / 标准 / 松 | `data-dcui-letter` | skin-base.css |
| 文字微调 | 段落间距 | 紧 / 标准 / 松 | `data-dcui-para-gap` | skin-base.css |
| 文字微调 | 首行缩进 | 关 / 开 | `data-dcui-indent` | skin-base.css |
| 元素微调 | 图片最大高度 | 标准 / 360 / 240 / 不限 | `data-dcui-img-max` | skin-base.css |
| 元素微调 | 表格字号 | 小 / 标准 / 大 | `data-dcui-table-fs` | skin-base.css |
| 元素微调 | 引用块字号 | 小 / 标准 / 大 | `data-dcui-quote-fs` | skin-base.css |
| 元素微调 | 焦点环 | 标准 / 强调色 | `data-dcui-focus` | skin-base.css |
| 元素微调 | 标题分隔线 | 关 / 开 | `data-dcui-heading-rule` | 5.17.0 · skin-base.css |
| 元素微调 | 密度（思考/工具行） | 紧凑 / 标准 / 宽松 | `data-dcui-density` | 5.18.0 · skin-base.css |
| 元素微调 | 代码块头部 | 显示 / 隐藏 | `data-dcui-code-header` | 5.18.0 · skin-base.css |
| 元素微调 | 代码行高 | 紧 / 标准 / 松 | `data-dcui-code-lh` | 5.19.0 · skin-base.css |
| 元素微调 | 隐藏思考块 | 关 / 开 | `data-dcui-hide-think` | 5.21.0 · skin-base.css |
| 元素微调 | 隐藏工具块 | 关 / 开 | `data-dcui-hide-tool` | 5.21.0 · skin-base.css |
| 块级微调 | 分隔线 | 标准 / 虚线 / 无 | `data-dcui-hr-style` | 5.22.0 · skin-base.css |
| 块级微调 | 列表缩进 | 紧 / 标准 / 松 | `data-dcui-list-indent` | skin-base.css |
| 块级微调 | 表格内边距 | 紧 / 标准 / 松 | `data-dcui-table-pad` | skin-base.css |
| 块级微调 | 标题字重 | 细 / 标准 / 粗 | `data-dcui-heading-weight` | skin-base.css |
| 块级微调 | 代码块内边距 | 紧 / 标准 / 松 | `data-dcui-code-pad` | skin-base.css |
| 元素细节 | 内联代码 | 标准 / 边框 / 无底色 | `data-dcui-code-inline` | 5.25.0 · skin-base.css |
| 元素细节 | 图片圆角 | 小 / 标准 / 大 / 直角 | `data-dcui-img-radius` | skin-base.css |
| 元素细节 | 列表项间距 | 紧 / 标准 / 松 | `data-dcui-li-gap` | skin-base.css |
| 元素细节 | 链接悬停 | 标准 / 无变化 / 加粗 | `data-dcui-link-hover` | skin-base.css |
| 元素细节 | 标题上间距 | 紧 / 标准 / 松 | `data-dcui-heading-gap` | skin-base.css |
| 元素细节 | 代码块圆角 | 小 / 标准 / 大 | `data-dcui-code-radius` | 5.26.0 · skin-base.css |
| 元素细节 | 表格圆角 | 小 / 标准 / 大 | `data-dcui-table-radius` | skin-base.css |
| 元素细节 | 引用块圆角 | 小 / 标准 / 大 | `data-dcui-quote-radius` | skin-base.css |
| 元素细节 | 输入框圆角 | 小 / 标准 / 胶囊 | `data-dcui-input-radius` | skin-base.css |
| 元素细节 | 代码字体 | 标准 / 衬线 / 无衬线 | `data-dcui-code-font` | skin-base.css |
| 元素细节 | 气泡内边距 | 紧 / 标准 / 松 | `data-dcui-bubble-pad` | 5.27.0 · skin-base.css |
| 元素细节 | 滚动条颜色 | 标准 / 强调色 / 淡 | `data-dcui-scrollbar-color` | skin-base.css |
| 元素细节 | 链接颜色 | 强调色 / 正文色 / 淡 | `data-dcui-link-color` | skin-base.css |
| 元素细节 | 引用斜体 | 关 / 开 | `data-dcui-quote-italic` | skin-base.css |
| 元素细节 | 标题字间距 | 紧 / 标准 / 宽 | `data-dcui-heading-letter` | skin-base.css |
| 颜色细节 | 内联代码文字 | 标准 / 强调色 / 淡 | `data-dcui-code-ink` | 5.28.0 · skin-base.css |
| 颜色细节 | 图片悬停 | 关 / 开 | `data-dcui-img-hover` | skin-base.css |
| 颜色细节 | 引用文字色 | 标准 / 强调色 / 淡 | `data-dcui-quote-ink` | skin-base.css |
| 颜色细节 | 标题颜色 | 标准 / 强调色 / 淡 | `data-dcui-heading-color` | skin-base.css |
| 颜色细节 | 表格行悬停 | 关 / 开 | `data-dcui-table-hover` | skin-base.css |
| 字重与阴影 | 正文字重 | 标准 / 中 500 / 半粗 600 | `data-dcui-body-weight` | 5.29.0 · skin-base.css |
| 字重与阴影 | 计时字号 | 小 11px / 标准 / 大 14px | `data-dcui-timer-fs` | skin-base.css |
| 字重与阴影 | 气泡外发光 | 关 / 开 | `data-dcui-bubble-glow` | skin-base.css |
| 字重与阴影 | 图片描边 | 关 / 开 | `data-dcui-img-border` | skin-base.css |
| 字重与阴影 | 代码块阴影 | 关 / 开 | `data-dcui-code-shadow` | skin-base.css |
| 细节补充 | 列表标记颜色 | 标准 / 强调色 / 淡 | `data-dcui-list-bullet` | 5.30.0 · skin-base.css |
| 细节补充 | 分隔线宽度 | 短 50% / 标准 / 满宽 | `data-dcui-hr-width` | skin-base.css |
| 细节补充 | 图片宽度 | 60% / 80% / 标准 100% | `data-dcui-img-width` | skin-base.css |
| 细节补充 | 引用边框宽 | 细 2px / 标准 / 粗 5px | `data-dcui-quote-border` | skin-base.css |
| 细节补充 | 链接下划线 | 细 / 标准 / 粗 | `data-dcui-link-underline` | skin-base.css |
| 排版补充 | 分隔线颜色 | 标准 / 强调色 / 淡 | `data-dcui-hr-color` | 5.33.0 · skin-base.css |
| 排版补充 | 图片阴影 | 关 / 开 | `data-dcui-img-shadow` | skin-base.css |
| 排版补充 | 单元格对齐 | 标准 / 顶 / 居中 | `data-dcui-cell-valign` | skin-base.css |
| 排版补充 | 段落首行缩进 | 关 / 开（2em） | `data-dcui-para-indent` | skin-base.css |
| 排版补充 | 有序列表编号 | 标准 / 罗马 / 字母 | `data-dcui-ol-style` | skin-base.css |
| 排版补充 2 | 图片对齐 | 标准 / 居中 | `data-dcui-img-align` | 5.35.0 · skin-base.css |
| 排版补充 2 | 引用块内边距 | 紧凑 / 标准 / 宽松 | `data-dcui-quote-pad` | skin-base.css |
| 排版补充 2 | 表格边框颜色 | 标准 / 强调色 / 淡 | `data-dcui-table-border` | skin-base.css |
| 排版补充 2 | 标题大写 | 关 / 开 | `data-dcui-heading-upper` | skin-base.css |
| 排版补充 2 | 段落对齐 | 标准 / 两端对齐 | `data-dcui-para-align` | skin-base.css |
| 细节补充 2 | 表头大写 | 关 / 开 | `data-dcui-table-head-upper` | 5.37.0 · skin-base.css |
| 细节补充 2 | 气泡描边 | 关 / 开 | `data-dcui-bubble-border` | skin-base.css |
| 细节补充 2 | 代码字重 | 标准 / 中 500 | `data-dcui-code-weight` | skin-base.css |
| 细节补充 2 | 图片不透明度 | 标准 / 略淡 85% | `data-dcui-img-opacity` | skin-base.css |
| 细节补充 2 | 分隔线加粗 | 关 / 开（2px） | `data-dcui-hr-thick` | skin-base.css |
| 细节补充 3 | 强调文字字重 | 标准 / 加粗 750 | `data-dcui-emph-weight` | 5.38.0 · skin-base.css |
| 细节补充 3 | 代码块描边 | 关 / 开 | `data-dcui-code-border` | skin-base.css |
| 细节补充 3 | 列表标记字号 | 小 0.85em / 标准 / 大 1.15em | `data-dcui-marker-size` | skin-base.css |
| 细节补充 3 | 标题斜体 | 关 / 开 | `data-dcui-heading-italic` | skin-base.css |
| 细节补充 3 | 高亮文字样式 | 标准 / 强调色 / 无 | `data-dcui-mark-style` | skin-base.css |
| 细节补充 4 | 表格数字等宽 | 关 / 开 | `data-dcui-table-tabular` | 5.39.0 · skin-base.css |
| 细节补充 4 | 表头字重 | 标准 / 加粗 700 | `data-dcui-table-head-weight` | skin-base.css |
| 细节补充 4 | 代码 Tab 宽 | 标准 / 4 / 8 | `data-dcui-code-tab-size` | skin-base.css |
| 细节补充 4 | 分隔线变淡 | 关 / 开（opacity .55） | `data-dcui-hr-soft` | skin-base.css |
| 细节补充 4 | 标题大写 | 关 / 开 | `data-dcui-heading-upper` | skin-base.css |
| 性能 | 省渲染 | 开 / 关 | `data-dcui-offscreen` + 行 `data-dcui-far` | 03-offscreen.js + 60-content.css |

## 二、行为机制（lib/client/*.js）

| 模块 | 做什么 | 关键实现 |
|---|---|---|
| 00-constants | 版本、API、存储键、默认值、白名单 merge | `VERSION` / `DEFAULTS` / `merge()` |
| 01-widths | 宿主宽度键（`dsh.layout.widths` / `dsh.conversation.contentWidth`）跨端口记忆 | `collectWidths()` / `syncWidths()` |
| 02-storage | localStorage 读写 + 属性投影 | `readLocal/writeLocal/project/loadSettings/saveSettings` |
| 03-offscreen | 离屏行标记（IntersectionObserver，2000px rootMargin） | `data-dcui-far`，MutationObserver 驱动 |
| 10-icons | SVG 图标（齿轮/关闭/清单/靶心） | `Icon` |
| 20-popover | 浮层定位：自动选向、视口钳制、Esc/点外关闭、固定 maxHeight + 内部滚动 | `useIsoLayoutEffect` 绘制前定位（5.7.0） |
| 21-atoms | Switch / Select / Seg / TextArea | TextArea 只在点「应用」时提交 |
| 22-advanced | 高级设置：自定义 CSS / 字体名 / 导出导入 | copy = navigator.clipboard |
| 25-fine | 样式方案（一键）+ 文字微调 3 项 + 元素微调 7 项 | STYLE_SCHEMES 表集中定义 |
| 26-search | 设置面板搜索（多词 AND + 英文 key 别名 + 无结果提示）+ 分组折叠 + 一键展开/折叠全部 + 已调整项清单（单项恢复默认）+ 搜索态折叠守卫 + 打开自动聚焦搜索框 | DOM 级过滤，不改 vnode；折叠状态存 localStorage |
| 27-more | 排版补充 3 设置组（5 项：强调色/链接字重/表头居中/分隔线间距/标题居中） | 独立模块，避免 22-advanced 越过 250 行预算 |
| 好玩设定 | 标题渐变字 | 关 / 强调色 / 彩虹 | `data-dcui-heading-gradient` | 5.40.0 · 纯 CSS 渐变文字 |
| 好玩设定 | 极光流动背景 | 关 / 开 | `data-dcui-aurora-bg` | 14s 呼吸流动 |
| 好玩设定 | 气泡悬停上浮 | 关 / 开 | `data-dcui-bubble-float` | hover translateY(-3px) |
| 好玩设定 | 代码块扫描高光 | 关 / 开 | `data-dcui-code-shine` | 3.6s 扫描光带 |
| 好玩设定 | 状态点呼吸灯 | 关 / 开 | `data-dcui-status-pulse` | 复用 dcui-state-pulse || 28-play | 🎲 随机主题骰子：一次随机 16 个自由维度 | 新模块，localStorage 即时生效 |
| 28-play | 设置方案快照：保存/加载/删除命名方案 | 独立 localStorage key，不进 state |
| 28-play | 🎁 主题盲盒：抽卡动画 + 结果揭晓 + 再应用 | 5.43.0 · CSS 翻转开箱 |
| 29-keys | 面板快捷键：1-5 切模板 / 聚焦搜索 | 独立 hook 模块 |
| 30-io | 方案文件导出/导入（Blob 下载 + FileReader，带类型校验） | 5.45.0 · 独立模块 |
| 好玩设定 2 | 打字光标呼吸 / 消息入场 / 滚动条渐隐 / 选中发光 / 气泡微倾 | 各 `data-dcui-*` | 5.41.0 · 纯 CSS |
| 成熟机制 | 输入光标主题色 | 关 / 强调色 | `data-dcui-caret-theme` | 5.42.0 · caret-color |
| 成熟机制 | 折叠行平滑动画 | 关 / 开 | `data-dcui-fold-smooth` | disclosure-header transition |
| 23-settings | 设置按钮 + 设置面板（34 组 159 项） | touched 竞态保护、latest ref |
| 24-dock | 齿轮按钮 portal 到 body + 锚点定位（卡片左侧外） | 值相同不更新（5.7.0） |
| 30-clocks | 块级实时计时（思考/运行/搜索类） | 事件驱动 + 250ms tick（5.7.0 重写） |
| 31-tool-status | 工具调用状态色扫描 | `data-dcui-tool-status` = ok/error/warn/running（5.7.0 新增） |
| 35-busy | 运行态桥接 | `html[data-dcui-busy]`，MutationObserver 驱动（5.7.0） |
| 40-skin-watch | 样式热更新：/api/rev 轮询 + /api/skin 原地替换 style | 1.5s，失败 4 次降级 link 通道（30s） |
| 41-geometry | 几何/钩子诊断上报（img beacon → diag.json） | 15s |
| 50-entry | apply(ctx)：注册 overlay 槽 + 启动各 effect | — |

## 三、样式层（assets/css）

- **双层皮肤**：`global/` 8 个（全局）+ `conversation/` 9 个（会话）+ `skin-base.css` 继承层
- **预设自定义（default）**：5.1.0 继承层 420 条（`html:not([data-dcui-theme])` 限定）+ 5.6.0 V4 档 39 条 + 折叠行/源代码行框
- **四套模板**：Cursor / Codex / Claude / Gemini（`html[data-dcui-theme="..."]` 限定）
- **V4 档内容**（预设自定义下生效）：
  - 每行带框：callRow 圆角 8px / padding 4px 10px / margin 2px 0 / 淡蓝底 / inset 1px 边框
  - 状态色：ok 绿 / error 红 / warn 黄 / running 蓝（左侧 2px 状态条 + 底色 + 脉冲点）
  - 上下文注入框（border-left 3px）、思考区左边框 2px、用户气泡 20px、think-clock 徽章
  - 折叠行（思考/运行命令/读取图片/工具调用）+ 源代码横幅：`[data-disclosure-header]` / `[data-code-block-banner]` 同一套框
  - 输出内容框：`[data-chat-flow-kind="assistant-step"]` → #F9F9F9（暗色 #171717）

## 四、门禁（verification/，14 套 224 条）

| 门禁 | 条数 | 覆盖 |
|---|---|---|
| verify-host | 23 | 注入表、CSS 完整性、四条路由、宽度链路、转义 |
| verify-client | 31 | 槽注册、渲染、降级、状态色/计时事件驱动/浮层 layout effect |
| verify-clock | 7 | jsdom 造真实 DOM 验证计时与可访问性 |
| verify-popover | 16 | 真实 React 事件验证浮层四路开关 |
| verify-design | 13 | 设计文档与 CSS token 双向相等 |
| verify-layout | 13 | 入口定位只依赖宿主锚点 |
| verify-perf | 7 | 选择器长度、!important 预算、合成友好动效 |
| verify-docs | 11 | 版本/挂载点/断言数三处一致 |
| verify-runtime | 9 | jsdom 真跑：热替换与宽度上报时序 |
| verify-anchor | 6 | 浮层选向与视口钳制 |
| verify-fallback | 4 | fetch 不可用退到 link 通道 |
| verify-structure | 13 | 模块数量、行数上限、产物与源码一致 |
| verify-settings | 12 | 设置项 值→DOM 属性→CSS 链路完整 |
| verify-themes | 59 | 四套模板完整性、差异性与优先级、预设自定义继承 v4 |
| 视觉维度 3 | 代码语言标签 / 引用底色 / 链接斜体 / 图片相框 / 气泡边缘高光 | 5.46.0 · 纯 CSS |
| 31-recent | 最近使用：记录最近调整的 5 个键 + 一键重置 | 5.48.0 · 独立模块 |
| 视觉维度 4 | 列表符号 / 代码外发光 / 标题等宽 / 链接箭头 / 滚动条发光 | 5.49.0 · 纯 CSS |
| 32-diag | 运行状态诊断面板：皮肤监听的健康自查（心跳/版本核对/样式规则数） | 5.50.0 · 独立模块 |
| 面板机制 | 透明度（不透明/毛玻璃/半透，实时预览）+ 停靠位（自动/左/右） | 5.51.0 · 纯 CSS |
| 33-snapshot | 会话快照：记录基准设置 + 一键回退（零侵入 update） | 5.52.0 · 独立模块 |
| 34-carousel | 主题轮播：定时自动切换 5 套模板（像屏保，可设间隔） | 5.53.0 · 独立 localStorage |
| 35-scenes | 一键情景模式：护眼 / 专注 / 演示（组合多键，走 update 白名单） | 5.55.0 · 独立模块 |
| 视觉维度 5 | 气泡磨砂 / 计时字号 / 状态点位置 / 选中高亮 / 焦点环 | 5.55.0 · 纯 CSS |
| 真实 DOM 钩子 | kbd 键帽 / details 折叠块 / error 错误态着色 | 5.56.0 · 纯 CSS |
| 36-nav | 分组快速跳转栏：156 项设置的目录式导航，点击 chip 平滑滚动 | 5.57.0 · 纯 DOM |
| 无障碍 | 高对比度（关/开/跟随系统 prefers-contrast）+ forced-colors 兼容 | 5.58.0 · WCAG |
| 无障碍 | 减少透明度 / 减少数据偏好适配（毛玻璃与动画自动降级） | 5.59.0 · 响应式 |
| 真实宿主钩子 | 输入框占位文字（默认/强调/柔和）/ 历史消息淡化 | 5.60.0 · 高特异性覆盖 |
| 37-share | 主题分享链接：diff 编码进 URL hash + 一键复制/粘贴应用闭环（UTF-8 base64url，类型白名单） | 5.61–5.62 · 轻量分享 |
| 40-workspace | 小布样式方案：5 套预设（自动跟进新设置）+ 4 类标签 + 8 上限 | 6.0.0 · 架构重构 |
| 41-workspace-ui | Tab 工作区 UI：主标签预设首页 / 子标签分类设置 / 保存恢复 / 搜索协调 | 6.0.0 |

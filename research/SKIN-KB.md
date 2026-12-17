# 皮肤系统知识库（SKIN-KB）

> 目的：为「四套对标模板（Cursor / Codex / Claude Code / Gemini）+ 自由组合」提供依据。
> 原则：先摸清宿主原生能力，再对照外部平台，最后才设计。
> 证据根：`work/dsh-cursor/research/host-source-v2.26.0/`（宿主真实源码）、
> `work/dsh-plugin-survey/`（插件生态）、`work/tmp/catalog/`（插件市场全量目录）。

---

## 一、DSH 原生到底支持什么

### 1.1 三层结构

| 层 | 数量 | 前缀 | 能否被插件改 |
|---|---|---|---|
| 静态色板 | ~120 | `--dsw-static-*` | 可以，但不该改（是调色板原值） |
| 语义 token | 240（含两套主题） | `--dsw-alias-*` | **应该改这一层** |
| 宿主自有变量 | 12 | `--dsh-*` | **官方调节点，最该用** |

### 1.2 宿主自有变量（12 个，权威调节点）

```
--dsh-content-font-size          内容字号（正文），默认 14px
--dsh-content-font-delta         字号增量
--dsh-content-font-delta-secondary  次要字号增量
--dsh-composer-card-max-width    输入框最大宽度
--dsh-composer-dock-inset        输入框停靠内边距
--dsh-composer-hint              输入框提示
--dsh-composer-side-clearance    输入框侧向留白
--dsh-composer-text-max-height   输入框文本最大高度
--dsh-composer-model-icon-display  模型图标显示
--dsh-composer-model-text-display  模型文字显示
--dsh-scrollbar-thumb            滚动条滑块
--dsh-scrollbar-thumb-hover      滚动条滑块悬停
```

**关键**：`--dsh-content-font-size` 是宿主**自己**的正文变量，改它比改 `--dcui-body-fs` 更根本 ——
宿主所有 `font-size: var(--dsh-content-font-size, 14px)` 的地方都会跟着变。

### 1.3 语义 token 分类（240 个）

| 类别 | 数量 | 用途 |
|---|---|---|
| `alias-bg-*` | 16 | 背景层（base / layer-1/2/3 / mask） |
| `alias-label-*` | 14 | 文字色（primary / secondary / tertiary / caption…） |
| `alias-border-*` | 8 | 边框（l1 0.04 → l4 0.16） |
| `alias-state-*` | 13 | 状态色（business / success / warn / error） |
| `alias-button-*` | 15 | 按钮（floating fill / hover） |
| `alias-markdown-*` | 8 | Markdown（code-block / inline-code / quote） |
| `alias-json-*` | 7 | JSON 语法高亮 |
| `alias-file-*` | 6 | 文件图标 |
| `specific-sidebar-*` | 13 | 侧边栏专用 |
| `static-neutral-*` | 38 | 中性色阶（00 → 1000） |
| `static-deepseek-*` | 11 | DeepSeek 品牌色 |
| `static-blue/green/red/amber-*` | 12/6/8/5 | 功能色阶 |

**实测约束**（血泪）：
- `--dsw-alias-link` **不存在**（曾误用，导致 `--dcui-accent` 整条失效、选中项隐形）
- 正确的蓝是 `--dsw-static-blue-500` = `rgb(59, 130, 246)`
- DeepSeek 品牌蓝是 `--dsw-static-deepseek-500` = `rgb(65, 118, 230)`

### 1.4 实际可调的视觉维度

| 维度 | 宿主变量 | 插件变量 | 实测范围 |
|---|---|---|---|
| 正文字号 | `--dsh-content-font-size` | `--dcui-body-fs` | 14 / 16 / 18 |
| 行高 | — | `--dcui-leading-normal` | 1.45 / 1.6 / 1.8 |
| 代码字号 | — | `--dcui-code-fs` | 11 / 13 / 15 |
| 气泡圆角 | — | `--dcui-bubble-radius` | 10 / 24 / 999 |
| 对话列宽 | `--dsh-composer-card-max-width` | `--dcui-lane-max` | 620 / 780 / 960 |
| 圆角阶梯 | `--dsw-radius-sm/md/panel` | `--dcui-radius-*` | 6 / 10 / 12 / 14 |
| 强调色 | `--dsw-static-blue-500` 等 | `--dcui-accent` | 任意 |
| 背景 | `--dsw-alias-bg-*` | `--dcui-surface` | 任意 |
| 文字 | `--dsw-alias-label-*` | `--dcui-fg` | 任意 |
| 边框 | `--dsw-alias-border-l1..l4` | `--dcui-stroke*` | 0.04 → 0.16 |
| 滚动条 | `--dsh-scrollbar-thumb` | — | 任意 |

---

## 二、四平台视觉特征

### 2.1 对照表

| 维度 | Cursor | Codex | Claude Code | Gemini |
|---|---|---|---|---|
| 气质 | IDE 专业 | 终端极简 | 纸张手记 | Material You |
| 主背景 | `#1E1E1E` / `#FFFFFF` | `#0D0D0D` | `#FAF9F5` 奶油白 | `#131314` / `#FFFFFF` |
| 面板层 | `#252526` | `#1A1A1A` | `#F5F2EC` | `#1E1F20` |
| 强调色 | `#3794FF` VS Code 蓝 | `#10A37F` OpenAI 绿 | `#D97757` Terracotta 橙 | `#4285F4` Google 蓝 |
| 主文字 | `#CCCCCC` | `#ECECEC` | `#1F1E1D` 近黑 | `#E3E3E3` |
| 次文字 | `#8C8C8C` | `#9B9B9B` | `#6B6862` | `#9AA0A6` |
| 边框 | `#3C3C3C` | `#2A2A2A` | `#E5E0D8` | `#3C4043` |
| 圆角 | 6px 小 | 8px | 12px 大 | 16px 很大 |
| 正文字号 | 14px | 15px | 16px | 16px |
| 行高 | 1.5 | 1.6 | 1.7 | 1.6 |
| 字体 | 系统 UI + JetBrains Mono | 等宽为主 | 衬线标题 + 无衬线正文 | Google Sans / Roboto |
| 消息间距 | 紧凑 | 紧凑 | 宽松 | 中等 |
| 气泡圆角 | 8px | 8px | 16px | 20px |
| 代码块 | 深灰底 + 细边框 | 纯黑底 + 无边框 | 米色底 + 无边框 | 深灰底 + 圆角大 |
| 特征元素 | 行号、diff 色条 | 命令提示符 `>` | 项目符号、斜体强调 | 渐变光晕、图标 |

**证据等级说明**：
- **Claude**：`#D97757` 有多个第三方色板佐证（colorarchive / colr.app / brands.nickharty），"warm off-white, soft near-black, terracotta as only strong color" 是公认描述。**已证实**
- **Cursor**：VS Code 深色主题是公开事实（`#1E1E1E`/`#252526`/`#3794FF` 是 VS Code Dark+ 标准值）。**已证实**
- **Codex**：`#10A37F` 是 OpenAI 品牌绿（ChatGPT 图标色），CLI 深色终端风格。**部分推断**（未拿到官方主题文件）
- **Gemini**：`#4285F4` 是 Google 蓝（公开品牌规范），Material You 圆润风格。**已证实**

### 2.2 各平台的"独有元素"（DSH 原生没有，值得扩展）

| 平台 | 独有元素 | 在 DSH 上的落地方式 |
|---|---|---|
| Cursor | 行内 diff（+绿/-红 色条） | 代码块左侧加 diff 色条（需宿主给 diff 数据，否则只做静态样式） |
| Cursor | 文件引用 chip（`@file.ts:12`） | 消息里的路径自动变成可点 chip（纯 CSS + 正则） |
| Codex | 命令提示符 `>` 前缀 | 用户消息前加 `>` 装饰（纯 CSS `::before`） |
| Codex | 审批提示（Approve/Deny） | DSH 已有权限选择器，可套用其按钮样式 |
| Claude | 斜体"思考中" | `[data-thinking]` 斜体 + 暖色 |
| Claude | 项目符号列表风格 | `ul > li::marker` 改成 `–` 或 `·` |
| Gemini | 渐变光晕（顶部） | `body::before` 径向渐变（低透明度，不影响阅读） |
| Gemini | 圆角卡片群 | 统一 16px 圆角 |

---

## 三、四套模板的 token 映射

### 3.1 设计原则（据 claude-theme 源码修正）

**修正前**：只改语义层 `--dsw-alias-*`，不动 `--dsw-static-*`。
**修正后**：**改 static 色板才是正解**。

依据：`@chenrunhua/dsh-claude-theme@0.1.4` 的 `client.js` 实测覆盖 82 个变量，
分布如下（`grep --dsw-*\s*:` 统计）：

| 类别 | 数量 | 作用 |
|---|---|---|
| `static-neutral-*` | 38 | **整个中性色阶**（00→1000），一次换掉所有灰 |
| `static-blue-*` | 12 | 蓝色阶 |
| `static-deepseek-*` | 10 | 品牌蓝色阶 |
| `alias-file-*` | 6 | diff 的 added/removed 底色与行号槽 |
| `alias-border-*` | 5 | l1/l2/l3/l4 |
| `alias-button-*` | 2 | tool-bar fill/hover |
| `alias-code-*` | 2 | diff added/deleted |
| `specific-bubble-*` | 2 | 气泡 |
| `alias-state-done-primary` | 1 | 完成态（Claude 用 #8f5f3a 替代紫） |
| `menu-surface-fill` / `specific-menu` / `alias-menu-*` | 3 | **弹层不透明** |

**为什么改 static 更有效**：alias 全是 `var(--dsw-static-*)` 的引用。
改 `--dsw-static-neutral-*` 一处，所有引用它的 alias 自动跟着变 ——
比逐个改 alias 少改一个数量级，也不会漏。

**设计原则（修正后）**：
1. **每套模板改 60 个 static + 约 20 个 alias 补充**（diff/menu/bubble/border/state）
2. 模板挂在 `html[data-dcui-theme="cursor"]` 下
3. **弹层必须显式给不透明底**（`menu-surface-fill` / `specific-menu`），否则透出后面内容
4. 自由组合 = 把模板拆成维度，每维独立可选
5. 模板必须可被单维度覆盖：选了 Cursor 模板，仍能单独调字号

### 3.2 变量表（每套模板要覆盖的）

```css
/* 颜色（6 个） */
--dcui-surface          背景
--dcui-surface-raised   面板/浮层
--dcui-fg               主文字
--dcui-fg-muted         次文字
--dcui-stroke           边框
--dcui-accent           强调色

/* 形状（3 个） */
--dcui-radius-panel     面板圆角
--dcui-bubble-radius    气泡圆角
--dcui-radius-sm        小控件圆角

/* 排版（3 个） */
--dcui-body-fs          正文字号
--dcui-leading-normal   行高
--dcui-code-fs          代码字号

/* 布局（1 个） */
--dcui-lane-max         对话列宽
```

**共 13 个变量 × 4 套模板 = 52 个值**，全部集中在 `00-themes.css`。

### 3.3 四套模板取值

| 变量 | Cursor | Codex | Claude | Gemini |
|---|---|---|---|---|
| surface | `#1E1E1E` | `#0D0D0D` | `#FAF9F5` | `#131314` |
| surface-raised | `#252526` | `#1A1A1A` | `#F5F2EC` | `#1E1F20` |
| fg | `#CCCCCC` | `#ECECEC` | `#1F1E1D` | `#E3E3E3` |
| fg-muted | `#8C8C8C` | `#9B9B9B` | `#6B6862` | `#9AA0A6` |
| stroke | `#3C3C3C` | `#2A2A2A` | `#E5E0D8` | `#3C4043` |
| accent | `#3794FF` | `#10A37F` | `#D97757` | `#4285F4` |
| radius-panel | 8px | 8px | 12px | 16px |
| bubble-radius | 8px | 8px | 16px | 20px |
| radius-sm | 4px | 6px | 8px | 12px |
| body-fs | 14px | 15px | 16px | 16px |
| leading | 1.5 | 1.6 | 1.7 | 1.6 |
| code-fs | 12px | 13px | 14px | 13px |
| lane-max | 860px | 820px | 720px | 800px |

**注**：以上是**深色基准**。每套还需一份浅色覆盖（`html[data-dcui-mode="light"]`）。

---

## 四、自由组合的维度设计

把 13 个变量拆成 6 个用户可选项 + 1 个模板选择：

| 项 | 选项 | 映射变量 |
|---|---|---|
| **模板** | Cursor / Codex / Claude / Gemini / 自定义 | 全部 13 个（预设） |
| 字号 | 小 14 / 标准 16 / 大 18 | `--dcui-body-fs` |
| 行高 | 紧凑 1.45 / 标准 1.6 / 宽松 1.8 | `--dcui-leading-normal` |
| 代码字号 | 小 11 / 标准 13 / 大 15 | `--dcui-code-fs` |
| 气泡圆角 | 小 10 / 中 24 / 胶囊 999 | `--dcui-bubble-radius` |
| 对话宽度 | 窄 620 / 标准 780 / 宽 960 | `--dcui-lane-max` |
| 强调色 | 蓝/绿/橙/紫（或跟随模板） | `--dcui-accent` |

**优先级规则**（重要）：
```
模板预设 < 用户单项选择
```
即：选 Cursor 模板后，再手动改字号，字号生效、其余仍跟模板。
实现方式：模板写在 `html[data-dcui-theme="cursor"]`，
单项写在 `html[data-dcui-body="lg"]` 等**更高优先级**的选择器上，
且单项只在用户**显式改过**时才加属性（未改则不加，跟随模板）。

---

## 五、插件生态调研结论

### 5.1 规模

插件市场全量目录 `plugins.json` = **36,667 个插件**。
按 name 匹配 UI/皮肤关键词 = **866 个**。

### 5.2 关键项目

| 插件 | 说明 |
|---|---|
| `@deepseek-ai/dsh-client-ui-appearance` | **官方外观插件** —— 必读，是宿主认可的外观扩展方式 |
| `@deepseek-ai/dsh-skin-material-you` | 官方 Material You 皮肤 —— 证明"整套皮肤"是官方支持的模式 |
| `@deepseek-ai/dsh-client-ui-anime-theme` | 官方动漫主题 |
| `@chenrunhua/dsh-claude-theme` | **已有 Claude 主题** —— 需对比，避免重复 |
| `@dsh-electron/dsh-theme-studio` | 主题工作室（可视化编辑？） |
| `@domitor-syh/dsh-ui-skin-switcher` | 皮肤切换器 |
| `@dsh-eac/skin-loader-pack` | 皮肤加载器 |
| `@dsh-external/dsh-client-ui-skin-*` | 十余个成套皮肤（air/arknights/kafka/doro…） |
| `@citisen/dsh-font` | 字体替换 |

### 5.2b `@chenrunhua/dsh-claude-theme@0.1.4` 源码拆解（已拉取）

包体 11 KB，`client.js` 20.4 KB，无构建步骤。

**结构**：
```
THEME_ID / TOKENS / TYPOGRAPHY / FALLBACK_CSS / injectStyle / CHROME_BASE
collectChromeRules()  ← 遍历 CSSOM，把 9-20px 的字号按比例缩放
```

**四个可学之处**：

1. **覆盖 82 个 token，重心在 static 色板**（38 neutral + 12 blue + 10 deepseek）
2. **弹层显式不透明**：README 原话「菜单改成不透明暖白，不再透出底下的内容」——
   正好对应我们踩过的浮层透视坑
3. **跟随宿主字号设置**：`collectChromeRules()` 读 DSH 自己的「设置 → 外观 → 字体大小」，
   把侧栏/顶栏/按钮/菜单里 9-20px 的字号按比例缩放
4. **不打包字体**：Anthropic 字体归 Anthropic 所有，只允许个人使用；
   没装就回退系统字体，主题颜色照常生效

**配色来源**：作者自述基于 OpenAI Codex 的 `absolutely` 主题调校，
保留纸白 `#fcfcfb`、近黑 `#181817`、赤陶 `#da7756`（注意与官方品牌色 `#D97757` 略有差异）。

**安装到 web profile**（不是 desktop）：`dsh plugin --profile web add @chenrunhua/dsh-claude-theme`

### 5.3 对我们的启示

1. **官方已有 appearance 插件** —— 说明"外观"是宿主一等公民，我们的插件应该**兼容**而非对抗
2. **皮肤以 npm 包形式分发**（`@dsh-external/dsh-client-ui-skin-*`）—— 每套皮肤独立包
3. **已有 Claude 主题** —— 我们要做的是**四套对标 + 组合**，不是单套
4. **命名惯例**：`dsh-client-ui-skin-<name>` / `dsh-client-ui-<feature>`

### 5.4 待补调研（下一轮）

- [ ] 拉取 `@deepseek-ai/dsh-client-ui-appearance` 的源码，看它怎么组织 token 覆盖
- [ ] 拉取 `@chenrunhua/dsh-claude-theme`，对比我们的 Claude 模板
- [ ] 拉取 `@dsh-external/dsh-client-ui-skin-air`，看单套皮肤的最小实现
- [ ] 确认宿主是否有 `appearance` 槽 / API，能被插件读取当前主题

---

## 六、落地计划

| 阶段 | 内容 | 产物 |
|---|---|---|
| P1 | 每套模板 60 static + 20 alias，建 `00-themes.css` | 四套模板可切换 |
| P2 | 设置面板加「模板」选择器 + 6 个单项 | 自由组合 |
| P3 | 浅色/深色双模式（每套模板两版） | `data-dcui-mode` |
| P4 | 平台独有元素（diff 色条、`>` 前缀、斜体思考、渐变光晕） | 特色增强 |
| P5 | 门禁：每套模板的 13 个变量都有值、对比度达标 | `verify-themes.mjs` |

**当前进度**：P0 调研完成（本文档）。

---

## 附：证据索引

| 结论 | 证据 |
|---|---|
| 宿主 240 token | `host-source-v2.26.0/design-platform.css` 512 行 |
| 宿主 12 变量 | 同目录全部 *.css 正则统计 |
| `--dsw-alias-link` 不存在 | 实测：用过它导致选中项隐形 |
| Claude `#D97757` | colorarchive.org/brands/anthropic/、colr.app/color/claude-terracotta/ |
| 866 个 UI 插件 | `work/tmp/catalog/package/v1/plugins.*.json`（36,667 条） |
| 官方 appearance 插件 | 同上，`@deepseek-ai/dsh-client-ui-appearance` |

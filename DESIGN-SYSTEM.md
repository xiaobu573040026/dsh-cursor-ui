# dsh-cursor-ui 设计体系 v1（4.0.0）

> 这份文档不是设计感想，是**可执行的规范**。每一条都对应 assets/css 分层（00-tokens + global/ + conversation/）里的一个变量或一条规则，
> 附录 A 的 token 表由脚本直接解析 CSS 生成，不是手抄 —— 所以文档与代码不可能漂移。

---

## 1. 三条设计原则

**P1 只用宿主语义 token。**
DSH 自带 141 个语义 token（--dsw-alias-*），深浅主题由它切换。插件写死任何颜色，
换主题就会露馅——这正是 2.x 黑屏、灰不统一的根源。

**P2 两层结构，不允许越层。**
L1 tokens 定义一次，L2 components 只消费 var()。组件里出现裸数值（除了 0、1px 边框、百分比）
或十六进制颜色，就是越层。

**P3 状态只有五种。**
idle / busy / done / warn / error。任何"这段东西现在怎么样"的表达都必须落到这五态之一，
不允许每个组件自创一套（2.x 有过 3 套并存的计时语义）。

---

## 2. 色彩体系

### 2.1 一个必须记住的坑

DSH 的 --dsw-alias-brand-primary 与 --dsw-alias-brand-text 解析下来是
--dsw-static-neutral-bluish-1000 = **rgb(15, 17, 21)** —— **近黑色，不是蓝色**。

所以任何"用品牌色把它变蓝"的想法都会得到"看起来没变"。真正的蓝在：

| 用途 | 宿主 token | 解析值 |
|---|---|---|
| 强调色 / 链接 / 运行中 | --dsw-alias-link | deepseek-500 = rgb(65, 118, 230) |
| 业务状态 | --dsw-alias-state-business-primary | 同上 |
| 轨迹/图表 | --dsw-alias-trajectory-accent | blue-500 = rgb(59, 130, 246) |

本插件的 --dcui-accent 指向 --dsw-alias-link。

### 2.2 色彩映射表

| 语义 | 插件 token | 宿主来源 |
|---|---|---|
| 主文本 | --dcui-fg | --dsw-alias-label-primary |
| 次文本 | --dcui-fg-muted | --dsw-alias-label-secondary |
| 弱文本 | --dcui-fg-faint | --dsw-alias-label-tertiary |
| 强调 | --dcui-accent | --dsw-alias-link |
| 表面 | --dcui-surface | --dsw-alias-bg-layer-2 |
| 凹陷表面 | --dcui-surface-sunken | --dsw-alias-bg-layer-1 |
| 抬升表面 | --dcui-surface-raised | --dsw-alias-bg-layer-3 |
| 描边 | --dcui-stroke | --dsw-alias-border-l1 |
| 强描边 | --dcui-stroke-strong | --dsw-alias-border-l2 |
| 悬停 | --dcui-hover | --dsw-alias-interactive-bg-hover |
| 强调上的前景 | --dcui-on-accent | --dsw-alias-label-on-color |

**唯一的两个十六进制**：#fff 只作为 --dcui-on-accent 与开关 thumb 的 **fallback**
（宿主 token 缺失时兜底）。它们不是主题色，不参与深浅切换。

---

## 3. 节奏

| 维度 | 取值 | 说明 |
|---|---|---|
| 间距 | 4 / 8 / 12 / 16 / 24 | 4 的倍数栅格，组件内距用 1–3 档，模块间距用 4–5 档 |
| 圆角 | 6 / 10 / 14 / 999 | sm 用于小控件与内嵌块，md 用于卡片，lg 用于浮层，pill 用于胶囊 |
| 字号 | 10 / 11 / 12 / 13 / 16 | 2xs 只给徽章数字，xs 给提示与 tooltip，sm 给控件，md 给标题，lg 留给正文（实际正文由宿主控制） |
| 行高 | 1.35 / 1.6 | 控件用 tight，段落用 normal |
| 动效 | 90 / 140 / 200ms | 交互反馈 90，状态切换 140，结构性变化 200；统一缓动 cubic-bezier(.2,.8,.2,1) |
| 控件高 | 24 / 28 / 32 | 由 --dcui-control-h 随密度档位切换 |
| 图标 | 16px | 统一 viewBox 24、stroke 1.7、currentColor |

---

## 4. 组件规范

### 4.1 入口行（conversation.input.overlay）

挂载点从 input.dock 换到 input.overlay，依据是宿主 InputBar.module.css 的契约注释：
.card 是 relative 定位上下文、.overlayAnchor 是 absolute + height:0 贴在卡片顶部、
条目按 bottom: 100% + gap 相对它定位。也就是说 **overlay 槽就是为"浮在输入卡上方"设计的**。

- 定位：position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%)
- 与 GoalBar 不同行，从根上避开横向挤压（dock 里除宿主三个 dock 外还挂着
  dsh-infinite-gen-5 与 dsh-memory-nexus 两个第三方项，横向空间本来就紧张）
- pointer-events: auto，避免宿主 overlay 容器吞掉点击
- 不再有任何自算坐标的代码
- **只在会话内出现**：宿主 InputBar.tsx:470 用 sessionId !== undefined && 包住整个锚点，
  切到插件页 / 非会话视图时按钮自然消失，不需要插件自己判断

### 4.2 胶囊与图标按钮（.dcui-chip / .dcui-iconbtn）

同源基类，只有内距与宽度不同。状态：默认 muted、hover 提亮到 fg、active 加强描边。
图标 16px，文字 12px/500，圆角 pill，高度随密度。

### 4.3 浮层（.dcui-pop）

portal + fixed，自动选向（上不够高就向下），视口钳制，max-height 70vh 内部滚动。
表面用 surface、描边 stroke、阴影 shadow-1、圆角 lg。表头 13px/600，关闭按钮 22×22。

### 4.4 计时徽章（.dcui-block-clock）

只在等待类块出现。运行中：busy 色 + 5px 脉冲点；已结算：done 色 + 实心点。
数字 tabular-nums，10px，胶囊圆角。

### 4.5 清单项（.dcui-list-item）

三态：pending（faint）、in_progress（fg，无删除线）、completed（faint + 删除线）。
状态点统一 6px，与 .dcui-dot 的 data-tone 共用五态映射。

### 4.6 悬浮名字

不用原生 title（约 1s 延迟），用 ::after + attr(data-label)，90ms 出现，
支持键盘 focus-visible。位置在控件正上方 8px。

---

## 5. 状态语义

| 态 | token | 用在 |
|---|---|---|
| idle | --dcui-state-idle | 待办、空闲、无数据 |
| busy | --dcui-state-busy | 运行中、进行中、计时脉冲、思考流 |
| done | --dcui-state-done | 完成、成功、结算后的计时 |
| warn | --dcui-state-warn | 阻塞、降级 |
| error | --dcui-state-error | 失败、错误文案、错误状态条 |

状态条用 background-image 的线性渐变画在左缘 2px，而不是 border —— 不改布局宽度。

---

## 6. 双主题

所有颜色经宿主 token 解析，深浅主题自动跟随，**插件不写第二套**。
唯一需要区分的是"表面层级"：surface / sunken / raised 三档由宿主 background-layer 决定，
组件按层级取用，不判断当前是深色还是浅色。

---

## 7. 已知边界（写在这里，避免下次又当成 bug 查）

1. **入口曾挂在 dock 被挤压**：dock 是横向 flex，除宿主自己的 GoalBar / Todo / Queue 外，
   运行时还挂着 dsh-infinite-gen-5 与 dsh-memory-nexus 两个第三方项。
   order / align-self / margin auto 全部受 slot wrapper 影响而不成立。
   4.0.1 起改用 overlay 挂载点（宿主为此设计的锚点），问题从根部消除。
2. **正文不碰字号**：宿主有自己的字号设置，插件硬写 px 会让用户设置失效。
3. **离屏让路默认关**：content-visibility 首次滚到未渲染区可能有一次高度校正，
   而"滚动时突然跳一下"是 2.x 被投诉最多的问题，这个交换交给用户在面板里决定。

> 本文件由 verification/assemble-design.cjs 从 design-template.md + token 表生成，不要直接编辑；
> 改叙述改 design-template.md，改变量改 assets/css 分层。

## 附录 A · token 全量表（由 assets/css 分层解析生成）

> 本表由脚本直接读取 CSS 生成，不是手抄。共 149 个 token。

### 间距 (space)（5）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-space-1 | 4px | 24 |
| --dcui-space-2 | 8px | 25 |
| --dcui-space-3 | 12px | 26 |
| --dcui-space-4 | 16px | 27 |
| --dcui-space-5 | 24px | 28 |

### 圆角 (radius)（13）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-radius-sm | 6px | 36 |
| --dcui-radius-md | 10px | 37 |
| --dcui-radius-lg | 14px | 38 |
| --dcui-radius-panel | 12px | 39 |
| --dcui-radius-pill | 999px | 40 |
| --dcui-radius-panel | 8px | 1279 |
| --dcui-radius-sm | 4px | 1280 |
| --dcui-radius-panel | 8px | 1301 |
| --dcui-radius-sm | 6px | 1302 |
| --dcui-radius-panel | 12px | 1323 |
| --dcui-radius-sm | 8px | 1324 |
| --dcui-radius-panel | 16px | 1345 |
| --dcui-radius-sm | 12px | 1346 |

### 字号 (font)（4）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-font-2xs | 10px | 42 |
| --dcui-font-xs | 11px | 43 |
| --dcui-font-sm | 12px | 44 |
| --dcui-font-md | 13px | 45 |

### 行高 (leading)（6）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-leading-normal | 1.6 | 47 |
| --dcui-leading-normal | 1.5 | 1283 |
| --dcui-leading-normal | 1.6 | 1305 |
| --dcui-leading-normal | 1.7 | 1327 |
| --dcui-leading-normal | 1.55 | 1349 |
| --dcui-leading-normal | 1.6 | 2465 |

### 动效 (motion)（20）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-dur-fast | 90ms | 52 |
| --dcui-dur-normal | 140ms | 53 |
| --dcui-dur-slow | 200ms | 54 |
| --dcui-ease | cubic-bezier(0.2, 0.8, 0.2, 1) | 55 |
| --dcui-dur-fast | 90ms | 1292 |
| --dcui-dur-normal | 140ms | 1293 |
| --dcui-dur-slow | 200ms | 1294 |
| --dcui-ease | cubic-bezier(0.2, 0.8, 0.2, 1) | 1295 |
| --dcui-dur-fast | 90ms | 1314 |
| --dcui-dur-normal | 140ms | 1315 |
| --dcui-dur-slow | 200ms | 1316 |
| --dcui-ease | cubic-bezier(0.2, 0.8, 0.2, 1) | 1317 |
| --dcui-dur-fast | 120ms | 1336 |
| --dcui-dur-normal | 200ms | 1337 |
| --dcui-dur-slow | 450ms | 1338 |
| --dcui-ease | cubic-bezier(0.165, 0.84, 0.44, 1) | 1339 |
| --dcui-dur-fast | 100ms | 1358 |
| --dcui-dur-normal | 150ms | 1359 |
| --dcui-dur-slow | 200ms | 1360 |
| --dcui-ease | cubic-bezier(0.4, 0, 0.2, 1) | 1361 |

### 尺寸 (metric)（9）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-control-h | 28px | 57 |
| --dcui-icon | 16px | 62 |
| --dcui-dot | 6px | 63 |
| --dcui-lane-max | 780px | 64 |
| --dcui-lane-max | 860px | 1285 |
| --dcui-lane-max | 820px | 1307 |
| --dcui-lane-max | 720px | 1329 |
| --dcui-lane-max | 800px | 1351 |
| --dcui-lane-max | 780px | 2464 |

### 色彩 (color)（25）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-fg | var(--dsw-alias-label-primary, rgb(28 28 28)) | 76 |
| --dcui-fg-muted | var(--dsw-alias-label-secondary, rgb(90 96 104)) | 77 |
| --dcui-fg-faint | var(--dsw-alias-label-tertiary, rgb(130 136 144)) | 78 |
| --dcui-accent | var(--dsw-alias-link, var(--dsw-static-blue-500, rgb(59, 130, 246))) | 88 |
| --dcui-surface | var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base)) | 89 |
| --dcui-surface-sunken | var(--dsw-alias-bg-layer-1, transparent) | 90 |
| --dcui-surface-raised | var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2)) | 91 |
| --dcui-stroke | var(--dsw-alias-border-l1, rgb(0 0 0 / 4%)) | 92 |
| --dcui-stroke-strong | var(--dsw-alias-border-l2, rgb(0 0 0 / 10%)) | 93 |
| --dcui-stroke-bold | var(--dsw-alias-border-l4, rgb(0 0 0 / 16%)) | 97 |
| --dcui-hover | var(--dsw-alias-interactive-bg-hover, rgb(0 0 0 / 5%)) | 98 |
| --dcui-on-accent | var(--dsw-alias-label-on-color, #fff) | 99 |
| --dcui-accent | rgb(55, 148, 255) | 207 |
| --dcui-accent | rgb(16, 163, 127) | 276 |
| --dcui-accent | rgb(217, 119, 87) | 345 |
| --dcui-accent | rgb(66, 133, 244) | 414 |
| --dcui-fg | var(--dsw-static-neutral-800, var(--dsw-alias-label-primary)) | 431 |
| --dcui-fg-muted | var(--dsw-static-neutral-600, var(--dsw-alias-label-secondary)) | 432 |
| --dcui-fg-faint | var(--dsw-static-neutral-500, var(--dsw-alias-label-tertiary)) | 433 |
| --dcui-fg | var(--dsw-static-neutral-200, var(--dsw-alias-label-primary)) | 439 |
| --dcui-fg-muted | var(--dsw-static-neutral-300, var(--dsw-alias-label-secondary)) | 440 |
| --dcui-fg-faint | var(--dsw-static-neutral-400, var(--dsw-alias-label-tertiary)) | 441 |
| --dcui-fg | rgb(10, 12, 16) | 2101 |
| --dcui-fg-muted | rgb(52, 58, 66) | 2102 |
| --dcui-fg-faint | rgb(96, 102, 110) | 2103 |

### 状态 (state)（5）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-state-idle | var(--dsw-alias-label-tertiary, rgb(130 136 144)) | 101 |
| --dcui-state-busy | var(--dsw-alias-state-business-primary, rgb(47 111 235)) | 102 |
| --dcui-state-done | var(--dsw-alias-state-success-primary, rgb(46 160 67)) | 103 |
| --dcui-state-warn | var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-warn-label)) | 104 |
| --dcui-state-error | var(--dsw-alias-state-error-primary, rgb(248 81 73)) | 105 |

### 阴影 (shadow)（1）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-shadow-1 | var(--dsw-elevation-panel, 0 8px 24px rgb(0 0 0 / 0.12)) | 107 |

### 版面 (layout)（24）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-card-gap | 8px | 31 |
| --dcui-card-tint | 5% | 32 |
| --dcui-card-radius-scale | 1 | 33 |
| --dcui-card-stroke | var(--dcui-stroke-bold, rgb(0 0 0 / 16%)) | 34 |
| --dcui-bubble-max | 85% | 109 |
| --dcui-bubble-radius | 24px | 110 |
| --dcui-card-radius | 10px | 111 |
| --dcui-bubble-tail | 0px | 117 |
| --dcui-bubble-radius | 8px | 1281 |
| --dcui-bubble-tail | 0px | 1288 |
| --dcui-bubble-max | min(640px, 85%) | 1289 |
| --dcui-bubble-radius | 8px | 1303 |
| --dcui-bubble-tail | 0px | 1310 |
| --dcui-bubble-max | 85% | 1311 |
| --dcui-bubble-radius | 16px | 1325 |
| --dcui-bubble-tail | 0px | 1332 |
| --dcui-bubble-max | 85% | 1333 |
| --dcui-bubble-radius | 20px | 1347 |
| --dcui-bubble-tail | 4px | 1354 |
| --dcui-bubble-max | 80% | 1355 |
| --dcui-bubble-border-color | var(--dcui-stroke-strong) | 2023 |
| --dcui-bubble-radius | 20px | 2461 |
| --dcui-card-radius | 10px | 2462 |
| --dcui-bubble-max | 85% | 2463 |

### 其他（37）

| token | 值 | 定义行 |
|---|---|---|
| --dcui-body-fs | 16px | 50 |
| --dcui-dock-top | 32px | 61 |
| --dcui-code-fs | 13px | 65 |
| --dcui-body-size | 15px | 73 |
| --dcui-leading | 1.6 | 74 |
| --dcui-composer-radius | 14px | 116 |
| --dcui-code-radius | 10px | 118 |
| --dcui-shimmer-dur | 2s | 119 |
| --dcui-body-fs | 14px | 1282 |
| --dcui-code-fs | 12px | 1284 |
| --dcui-msg-gap | 14px | 1286 |
| --dcui-composer-radius | 20px | 1287 |
| --dcui-code-radius | 4px | 1290 |
| --dcui-shimmer-dur | 2s | 1291 |
| --dcui-body-fs | 15px | 1304 |
| --dcui-code-fs | 13px | 1306 |
| --dcui-msg-gap | 16px | 1308 |
| --dcui-composer-radius | 0px | 1309 |
| --dcui-code-radius | 0px | 1312 |
| --dcui-shimmer-dur | 2s | 1313 |
| --dcui-body-fs | 16px | 1326 |
| --dcui-code-fs | 14px | 1328 |
| --dcui-msg-gap | 22px | 1330 |
| --dcui-composer-radius | 14px | 1331 |
| --dcui-code-radius | 12px | 1334 |
| --dcui-shimmer-dur | 3s | 1335 |
| --dcui-body-fs | 16px | 1348 |
| --dcui-code-fs | 14px | 1350 |
| --dcui-msg-gap | 20px | 1352 |
| --dcui-composer-radius | 26px | 1353 |
| --dcui-code-radius | 12px | 1356 |
| --dcui-shimmer-dur | 1.2s | 1357 |
| --dcui-code-border-color | var(--dcui-stroke-strong) | 1999 |
| --dcui-composer-radius | 26px | 2459 |
| --dcui-body-fs | 16px | 2466 |
| --dcui-code-fs | 13px | 2467 |
| --dcui-code-radius | 10px | 2468 |

---

## 8. 变更纪律

改任何组件前先问三句：

1. 这个值是 token 还是组件私有？能复用就复用，不能就新增 token —— 新增后它会自动出现在附录 A。
2. 这个颜色能不能用已有语义？不能就先在宿主 token 里找，找不到才记为例外并写进第 2 节。
3. 这个状态属于五态里的哪一个？不是五态之一，就先改语义模型，再改样式。

另外两条来自实际踩坑：

4. **不要跑覆盖式生成脚本之后不重跑门禁**。设计文档整篇由 design-template.md 生成，
   手改 DESIGN-SYSTEM.md 会在下次生成时丢失 —— 要改就改模板。
5. **诊断手段不能污染用户可见状态**。之前有个探针写 document.title 做诊断，
   把窗口标题覆盖成了 "DCUI rev …"。诊断要么不可见，要么用独立通道。

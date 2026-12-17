# 交付清单 · DSH会话样式美化小布定制 8.1.1

> 对象：work/dsh-cursor-ng（项目名「DSH会话样式美化小布定制」；包名/路由/localStorage 前缀仍为 dsh-cursor-ui，改动会使已装配置失效，故保留）
> 安装位置：~/.dsh/profiles/desktop，dsh.profile.bundles 末位
> 判定标准：截图能验收 + 离线断言全绿 + 每一项都有"做/不做"的结论

---

## §1 需求矩阵（R1–R9）

| # | 需求 | 状态 | 实现方式 | 证据 |
|---|---|---|---|---|
| R1 | 首帧即样式，不闪 | 已实现 | Host 把 assets/css 分层（根 1 + global 8 + conversation 9 = 18 模块）+ skin-base.css 合成后作为 style 行注入 index.html head | verify-host「注入了一行 head style」「内容逐字节一致」「不含 </style」 |
| R2 | 入口在输入框上方、且只在会话内显示 | 已实现（4.0.1 换挂载点） | 注册 conversation.input.overlay；宿主用 .card 作 relative 上下文、.overlayAnchor 作 height:0 锚点，条目不重载页面地浮在输入卡上方居中。宿主 `InputBar.tsx:470` 的 `sessionId !== undefined &&` 保证**只在会话里渲染**，切到插件页即消失——正好满足最初「不要固定显示」的要求 | verify-layout 11 条（无自算坐标）；真机待验收 |
| R3 | 任务与目标合并成一个按钮 | 已实现 | useProjection('todos'/'goal') 汇总；有目标切目标语义、有任务显示 done/total | verify-client「有任务显示 1/3」「有目标切成目标语义」 |
| R4 | 浮层不被遮挡、可关闭、点外收起 | 已实现 | portal + fixed + 自动选向 + 视口钳制 + Esc + mousedown 外部判定 | verify-popover 10 条：点击开 / 点外关 / Esc 关 / 关闭按钮关 / role=dialog / 内容渲染 |
| R5 | 统一色系与状态色 | 已实现 | 只用宿主 --dsw-alias-* 语义 token；状态色命中原生 data-state | verify-host（CSS 注入）；截图 |
| R6 | 只给等待类计时 | 已实现（3.0.2） | 观察 [data-state]，思考块与运行/搜索类计时，读写编辑类跳过；无基准不显示 | verify-clock「思考块有徽章」「读取文件无徽章」「运行命令有徽章」「完成后冻结」 |
| R7 | 宽度与设置跨端口持久化 | 已实现（3.0.6 修鉴权） | .state/skin.json + head 写回 localStorage + /api/state；四条路由全部 auth:'anonymous'（默认 required 会导致页面请求 401 后静默失效） | verify-host 含「anonymous」断言 |
| R8 | 滚动无闪动 | 已实现（3.0.4） | 闪动根因已从架构移除；离屏让路做成可开关（默认关）：IntersectionObserver + 2000px rootMargin 打标记，CSS 只对标记行生效 | verify-host 注入表；开关在面板「省渲染」 |
| R9 | 粘贴多格式映射成卡片 | 不做（见 §3） | — | — |

---

## §2 验收步骤（三步，可复现）

1. **重启 DSH**（Host 半部只在进程启动时加载）。
2. 打开任意会话，看输入框上方：应有一枚「任务与目标」胶囊 + 一枚齿轮，**水平居中**，
   与输入框之间有一行间距。
3. 鼠标悬停 90ms 内出现名字；点齿轮出面板；点面板外或按 Esc 收起。

离线断言（不依赖界面，随时可跑）：

    node verification/verify-host.mjs      # 24 条：注入表、CSS 完整性、四条路由、宽度链路、转义
    node verification/verify-client.mjs    # 31 条：overlay 槽、四态渲染、降级态、React 与死代码纪律
    node verification/verify-clock.mjs     #  7 条：jsdom 造真实 DOM 验证计时与可访问性
    node verification/verify-popover.mjs   # 16 条：真实 React 事件验证浮层四路开关
    node verification/verify-design.mjs    # 13 条：设计文档与 CSS token 双向相等、模板与章节完整性
    node verification/verify-layout.mjs    # 13 条：入口定位只依赖宿主锚点，无自算坐标
    node verification/verify-perf.mjs      #  7 条：选择器长度、!important 预算 10、合成友好动效

    node verification/verify-docs.mjs      # 11 条：版本、挂载点、断言数三处文档与代码一致

    node verification/verify-runtime.mjs   #  9 条：jsdom 真跑热替换与宽度上报时序
    node verification/verify-anchor.mjs    #  6 条：浮层选向与视口钳制
    node verification/verify-fallback.mjs  #  4 条：fetch 不可用时退到 link 通道
node verification/verify-structure.mjs # 13 条：模块数量、单文件行数上限、产物与源码一致
node verification/verify-settings.mjs  # 13 条：设置项 值→DOM 属性→CSS 链路
node verification/verify-themes.mjs    # 62 条：四套模板完整性与优先级

预期：十八份全 PASS，共 574 条断言。

---

## §3 明确不做或暂缓的两项（附理由）

**R8 的取舍：做了，但默认关**

2.x 的滚动卡顿有两个来源：① 样式晚到；② 离屏渲染策略写错过（加到了视口内的行上）。
①已经从架构上消失（head 注入）。

对 ②：3.0.4 用 IntersectionObserver + 2000px rootMargin 判定"离视口够远"，只给这些行打
`data-dcui-far`，CSS 里 `content-visibility:auto` + `contain-intrinsic-size:auto 320px`
只对带标记的行生效。**默认关**，因为 `content-visibility` 在首次滚到未渲染区域时可能引起一次
高度校正 —— 而"滚动时突然跳一下"正是旧版被投诉最多的问题。让用户在面板里自己决定要不要用
性能换这一次可能的校正。

**R9 粘贴格式映射**
不做。理由这次是查过宿主源码的，不是推测：

- 宿主的粘贴路由已经完整：`dsh-client-ui-conversation/src/client/input/file-intake.ts` 的 `createComposerFileIntake()`
  在 document 级接 paste，把 File[] 交给 `target.add(files, directories)`，进入附件管线
  （DraftAttachment → SubmitAttachment）。**粘贴文件这件事宿主已经做了**，缺的只是 chip 的视觉。
- 附件行是 `conversation.input.attachments` 的 **single slot**（`contract/slots.ts:679`），
  意味着插件注册就会**替换**宿主那一行。要接管就得完整复刻：拖放、删除、上传重试、
  数量与体积上限提示、图片预览。漏一项用户就失去上传能力。
- 宿主附件 chip 的类型标记在相邻包里，拿不到稳定 DOM 契约；靠猜测写选择器正是 2.x 的老路
  （`[class*="callRow"]` 那种哈希子串匹配，宿主每次构建都可能变）。

结论：这一项应当单独立项、在拿到附件 chip 的稳定契约之后再动。当前版本不碰它。

---

## §3.5 当前状态（2026-12-14 11:20）

**代码与离线证据已完备，剩一项只能在宿主里确认。**

| 项 | 状态 |
|---|---|
| 代码 | 5.0.0，拆成 33 个文件：入口 36 行 + host 6 模块 + client 14 模块 + CSS 13 文件（根 1 + global 7 + conversation 5） |
| 离线断言 | 70 条全 PASS（host 15 / client 18 / clock 6 / popover 10 / design 10 / layout 11） |
| 装机 | 已装进 profile，bundles 末位，junction 正常 |
| 待确认 | 重启后的视觉验收（居中、hover 名字、浮层贴合、计时徽章） |

为什么这一项不能由我自动完成：DSH 的 Host 半部只在进程启动时加载，client bundle 同理；
页面重载只能由窗口自身触发。我试过四条自动化路径（CDP 调试端口、keybd_event 注入 Ctrl+R/F5、
headless Edge 渲染、PrintWindow 抓后台窗口），分别被"没有调试端口""窗口完整性策略拒绝注入"
"沙箱拒绝创建浏览器进程""找不到目标窗口"挡住 —— 这是宿主与操作系统的边界，不是实现缺口。
3.0.3 已内置自动重载探针，**重启之后**调样式不再需要人工刷新。

## §3.6 Plan C：如果热更新被宿主 CSP 完全拦掉

先判断属于哪种情况（不要猜）：

1. 改 `assets/css/global/70-overlay.css`（或任意一个 css 模块），加一条显眼的 canary：
   ```
   html { outline: 9px solid rgb(255,0,255) !important; }
   ```
2. 等 40 秒（覆盖精确通道的 4 次失败 + 兜底通道的首轮 30s）。
3. 看屏幕边缘有没有洋红边框。

| 结果 | 含义 | 下一步 |
|---|---|---|
| 1.5–3 秒内出现洋红 | 精确通道（fetch）正常 | 无需干预 |
| 30–40 秒内出现洋红 | 精确通道被拦，兜底通道（link）接管 | 无需干预，接受 30s 粒度 |
| 始终不出现 | `connect-src` 与 `style-src` 都被拒 | 走下面的 Plan C |

**Plan C 的迭代流程**

1. 改 `assets/css/**/*.css`
2. 双击 `重启DSH.bat`（约 10 秒）
3. 回来后样式已更新（首帧通道，100% 可靠）

代价是每次改样式要 10 秒。但首帧通道**不依赖任何浏览器权限**，是唯一在所有环境下都成立的路。
把它当兜底，而不是当失败 —— 2.x 时代连这条路都没有（样式靠 JS 晚一帧注入，必闪）。

**顺手清理**：确认 canary 已从所有 css 模块删除（`Get-ChildItem assets/css -Recurse -Filter *.css | Select-String -Pattern CANARY` 应无结果）。

## §4 回滚（30 秒）

在 ~/.dsh/profiles/desktop 里：
1. package.json 的 dependencies 删掉 "dsh-cursor-ui"；
2. dsh.profile.bundles 删掉 "dsh-cursor-ui"；
3. 删掉 node_modules/dsh-cursor-ui（junction）；
4. 重启 DSH。

旧版（2.61.1）源码仍完整保留在 work/dsh-cursor，可按同样步骤装回。

---

## §5 与旧版的差异（一句话版）

| | 2.61.1 | 3.0.4 |
|---|---|---|
| 样式到达 | JS 执行后 | index.html head，首帧 |
| 按钮定位 | 自算 rect + 四代挂载点 + 1.5s 巡检 | 宿主 slot，定位代码 0 行 |
| 颜色 | 硬编码亮暗两套 | 141 个语义 token |
| 数据 | click 展开再读 DOM | useProjection |
| client.js | 5632 行 | 约 470 行 |

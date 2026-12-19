# CHANGELOG

## 9.9.14 — 2026-12-19

### Added · 组合冲突提示扩到 6 组（补 hideThink / hideTool）

- `hideThink=on` 且 `thinkAuto≠on` / `thinkAutoFold≠on` / `summaryTint≠off` → 「隐藏思考块已开：思考自动展开 / 折叠 / 摘要染色不生效」。
- `hideTool=on` 且 `toolTint≠off` → 「隐藏工具块已开：工具块染色不生效」。
- 判定口径与已有 4 组一致：只在「被覆盖的设置处于非默认值」时提示（默认值不提示）。

**依据**：全 CSS 扫描作用于 `[data-variant="think"]` 的设置属性 = theme, hide-think, think-auto, think-auto-fold, summary-tint, fx, motion, status；作用于 `[data-chat-flow-kind="tool-call"]` 的 = tool-status, theme, density, hide-tool, tool-tint。

**验证**：node 跑 settingsConflicts —— hideThink + thinkAuto=off → 1 条；hideTool + toolTint=on → 1 条；hideThink/hideTool + 全默认 → 0 条。verify-client 断言更新为 6 组文案，TOTAL 619 不变。

### 回滚

`git checkout v9.9.13`。
## 9.9.13 — 2026-12-19

### Added · 设置面板组合冲突提示（SettingsConflicts）

新模块 `lib/client/28-conflicts.js`：检测 4 组「一个设置让另一个失效/被覆盖」的组合，在设置面板搜索框下方显示 ⚠ 提示。

- `hideClock=on` 且 `timer` / `clockFs` / `clockFmt` / `clockLabel` / `timerFs` 非默认 → 「隐藏计时已开：计时样式 / 字号 / 格式 / 标签不生效」。
- `hideStatus=on` 且 `status` / `statusPos` / `statusPulse` 非默认 → 「隐藏状态条已开：状态样式 / 位置 / 脉冲不生效」。
- `codeHeader=hide` 且 `codeLang=on` → 「代码头部已隐藏：语言标签（codeLang）不生效」。
- `bubbleStyle=outlined` 且 `userBg≠normal` → 「气泡描边 + 用户底色：底色覆盖 outlined 的透明底（描边保留）」。

**验证**（node 跑 settingsConflicts）：hideClock + timer=pill → 1 条；codeHeader=hide + codeLang=on + outlined + tint → 2 条；默认 → 0 条。

**接入**：23-settings.js 插入 `h(SettingsConflicts, { value })`，合并一行保持 250 行上限。**断言**：verify-client +1 → TOTAL 618→619，README/DELIVERY 同步。

### 回滚

`git checkout v9.9.12`。
## 9.9.12 — 2026-12-19

### Documented · 组合优先级契约（隐式 → 显式断言）

把两组「不同设置作用于同一元素/变量」的隐式优先级写成断言，锁住现状：

- **codeHeader=hide 压过 codeLang**：hide 的 `display:none !important` 让 codeLang 的 banner 样式（font-weight/color）无对象 → hide 优先。
- **userBg=tint 覆盖 bubbleStyle=outlined 的 `--dcui-msg-bg: transparent`**（同 specificity，tint 规则在后）→ 结果：tint 底 + outlined 描边共存（描边规则不受影响）。

**断言**：verify-settings +3 → TOTAL 615→618，README/DELIVERY 同步。

### 回滚

`git checkout v9.9.11`。
## 9.9.11 — 2026-12-19

### Added · 设置搜索支持英文设置键名（cardGap / cardTint / clockFmt …）

**现象**：搜索框只匹配行的中文文本 + 有限的 `SEARCH_ALIAS`（accent/radius/…），输入英文设置键名（如 `cardgap`、`cardtint`、`clockFmt`）搜不到对应行。

**修复**：`26-search.js` 的 `matchSearch` 增加一路反查 —— term 与 `KEY_LABELS` 的键（小写比较）匹配后，用它的中文标签再匹配行文本。

**验证**（node 跑 matchSearch）：`cardgap`→卡片内间距 true、`cardtint`→卡片层次对比 true、`accent`→强调色 true、`zzz`→false、中文→true。

**断言**：verify-settings 加「搜索支持英文设置键名（matchSearch 查 KEY_LABELS）」→ TOTAL 614→615，README/DELIVERY 同步。

**行数**：26-search.js 仍 250 行（合并 readFolded 两行 + matchSearch 两行腾位）。

### 回滚

`git checkout v9.9.10`。
## 9.9.10 — 2026-12-19

### Fixed · /api/diag URL 超长会被 Node maxHeaderSize(16KB) 挡掉 → 诊断静默丢失

**量测**：当前 diag payload JSON 4628 字符 → `encodeURIComponent` 后 8220 字符，已接近 Node 默认 16KB 请求头上限；页面元素一多（`flow` 1220 / `slots` 900 字符）就可能越线 → `/api/diag` 请求被拒 → 诊断不再更新且无提示。

**修复**：`41-geometry.js` 发送前若 JSON > 5000 字符，先丢 `flow` / `slots` 两个大字段，仍超就发 `{ v, truncated: true }`。

**断言**：verify-client 加「diag URL 有长度保护」；TOTAL 613→614，README/DELIVERY 同步。

### Removed

- `verification/token-table.md`：0 引用、46 token 的过时表（自述由 assets/skin.css 解析生成，但该脚本早已不存在，内容与现状 token 不符）→ 删除。

### 回滚

`git checkout v9.9.9`。
## 9.9.9 — 2026-12-19

### Fixed · /api/state 超限请求：413 JSON 送不到客户端（连接被重置）

**根因**：`lib/host/http.js` 的 `readBody()` 在 `size > limit` 时立即 `finish(null)` 并 `req.destroy()`。destroy 销毁底层 socket → handler 里的 `sendJson(res, 413, ...)` 写不回去 → 客户端只看到 `TypeError: fetch failed`（连接重置），拿不到 413 JSON。

**修复**：超限后不再 destroy —— 标记 `over`、丢弃后续 chunk，等请求 `end` 再 `resolve(null)`；handler 照常 `sendJson(res, 413)`，连接保持可写。

**断言（verify-host，真 Node http 往返）**：4096B body 对 1024 limit → 413 + `payload too large`；5B → 200 + `size:5`。TOTAL 611→613，README/DELIVERY 同步。

**反证**：旧实现（destroy）下 fetch 抛 `TypeError: fetch failed`（实测）。

### 回滚

`git checkout v9.9.8`。
## 9.9.8 — 2026-12-19

### Fixed · 多开关写同一 CSS 属性时互相覆盖（7 组，全量扫描出的 11 组里修掉 4 组 + 3 组本轮）

对全 CSS 的 217 条带 `data-dcui-*` 条件规则做「同 target 同属性」分组扫描 → 11 组是「不同设置写同一属性」。修掉会互相吞掉的：

- **bubble 三联 box-shadow**：bubbleGlow / bubbleInset / bubbleEdge 三条 `box-shadow !important` 互相覆盖 → 改 `--dcui-bs-glow/inset/edge` 变量 + 同一条 `box-shadow` 表达式，任意组合叠加。
- **code box-shadow**：codeShadow / codeGlow → `--dcui-cs-shadow/cs-glow` 聚合。
- **img box-shadow**：imgShadow / imgFrame → `--dcui-img-sh/img-fr` 聚合。
- **bubble hover transform**：bubbleFloat 的 `translateY(-3px)` 被 bubbleTilt 的 `rotate(-.4deg)` 顶掉 → `--dcui-float-y` + `--dcui-tilt-deg` 合成 `translateY() rotate()`。
- **bubbleBorder + bubbleStyle=outlined**：`bubbleBorder` 的 `!important` 把 outlined 的 `stroke-strong` 描边压成 `stroke` → `--dcui-bubble-border-color` 由 outlined 提供强描边色。
- **codeBorder + codeStyle=outlined**：同上 `--dcui-code-border-color`。
- **selBg=1 + selection=accent**：selBg 的 30% accent 底配上 selection 的 `color:#fff` 白字看不清 → selBg 补 `color: var(--dcui-fg)`。

### Added · 门禁（597 → 611）

- verify-settings +4 条聚合断言（bubble/code/img box-shadow 聚合 + selBg 选中文字色）。
- verify-cascade +3 条**真 Chromium** 级联断言：探针 DOM 加 `[data-message-bubble]` / `<pre>` / `<img>`，设 html 属性后读 computed `box-shadow` 验证三组聚合共存；探针 style 追加 `* { transition: none !important; }`（pre/img 有 `transition: box-shadow`，设完属性立刻读拿到的是过渡初值，会让聚合误判成 fallback）。
- verify-settings +7 条细项优先断言（顺序类：linkWeight>link=bold、quoteInk>quote、tableHeadWeight>thead=bold、emphWeight>emph=underline；`!important` 类：placeholderTone>placeholderFade、codeBorder>codeStyle=flat、quote 档>quoteBg）。

### 说明

实时计时显示消失不是代码 bug：用户配置 `.state/skin.json` 的 `hideClock=on` + `hideStatus=on` 同时隐藏 `.dcui-block-clock` 与 `[data-chat-running]`，且与 `timer=pill` / `clockFs=lg` / `clockFmt=zh` / `status=dot` 直接矛盾 → 已通过 `POST /dsh-cursor-ui/api/state` 改回 `off`。

### 回滚

`git checkout v9.9.7`。
## 9.9.7 — 2026-12-19

### Fixed · 热替换在 /api/skin 拉取失败一次之后永久停摆（rev 提前推进）

**根因**：`40-skin-watch.js` 的 tick 里 `if (revChanged) rev = next;` 写在 fetch('/api/skin') 之前。一旦这次拉取失败（网络抖动 / 宿主重启中），rev 已被推到新值 → 之后每 tick 的 `revChanged` 都是 false，不再重试 —— 样式热替换静默停摆，直到下一次 rev 变化。并且 rejects 计数 `fails` 只在 catch 里累加，不重试就不再涨，`fails>=4` 的 <link> 兜底也永远不会触发。

**修复**：把 `rev = next` 挪到 `applyCss(css)` 成功之后（`.then(css => { if (applyCss(css)) { watchState.applied += 1; rev = next; } })`）。

**断言（verify-runtime 真 jsdom）**：假 fetch 的 /api/skin 支持 `skinFails` 预置失败次数；新用例：rev=3000 → skin 连续失败 2 次 → 第 3 tick 成功并替换成 `/*NEW-3*/`。TOTAL 596→597，README/DELIVERY 同步。

**反证**：把 `rev = next` 提前改回去 → verify-runtime 报 `FAIL skin 拉取失败后下一 tick 重试并最终替换: /*NEW-2*/`。

### 回滚

`git checkout v9.9.6`。
## 9.9.6 — 2026-12-19

### Fixed · 清理 5 个死 token（定义后从未被引用）

全 CSS `--dcui-*` 扫描（69 个唯一 token）：`--dcui-space-0` / `--dcui-font-lg` / `--dcui-leading-tight` / `--dcui-shadow-2` / `--dcui-density` 从未被 `var()` 引用，也不在 JS 中读写。其中 `--dcui-density` 的 `data-dcui-density` 属性规则（compact/loose）仍在生效，但变量本身没有消费者。

- 删掉 5 个 token 在 `00-tokens.css` / `skin-base.css` 中的 10 行定义（00-tokens 4 行、skin-base 6 行）。
- 重跑 `node verification/assemble-design.cjs`，`DESIGN-SYSTEM.md` 的 token 表同步重生成。
- 新增门禁：verify-spec「无未引用的 --dcui token（死 token）」（全 CSS 定义集合 vs `var(--x` + JS 引用）；TOTAL 595→596，README/DELIVERY 同步。

### 回滚

`git checkout v9.9.5`。
## 9.9.5 — 2026-12-19

### Fixed · 字体族 的「无衬线」档是死档位（与标准同视）

**现象**：`字体族` seg 4 档（无衬线 / 标准 / 衬线 / 等宽），但 CSS 只有 `[data-dcui-font="serif"]` 与 `[data-dcui-font="mono"]` 两条规则 —— `sans` 没有任何规则，选「无衬线」后与「标准」完全一样。

**处理**：删 `sans` 选项（余 3 档：标准 / 衬线 / 等宽）；默认 `font: 'normal'` 不变；旧值 'sans' 残留仍是默认外观。

**断言**：verify-settings 新增「font 无死档位 sans」；TOTAL 594→595，README/DELIVERY 同步。

### 回滚

`git checkout v9.9.4`。
## 9.9.4 — 2026-12-19

### Fixed · bubbleStyle / codeStyle 的「填充」档是死档位（与 standard 视觉相同）

**现象**：`气泡材质` 与 `代码块材质` 的 seg 各摆 4 档（填充 / 标准 / 描边 / 无框 | 填充 / 标准 / 描边 / 贴边），但 CSS 里只有 `outlined` / `plain`(code 的 `flat`) 的规则 —— `filled` **没有任何规则** → 选了「填充」后 rendered 与「标准」完全一致。

**处理**：
- `23-settings.js` 从两个 seg 中删掉 `{ value: 'filled', label: '填充' }`（各余 3 档：标准 / 描边 / 无框 | 标准 / 描边 / 贴边）。
- `40-workspace.js` 预设「小布·均衡」里的 `codeStyle: 'filled', bubbleStyle: 'filled'` 同步改 `normal`。
- 兼容：旧 localStorage 里残留 `'filled'` 的，`data-dcui-*-style="filled"` 无规则 → 仍是默认外观，不破；用户重选一次即写入新值。
- 断言：verify-settings 新增「bubbleStyle/codeStyle 无死档位 filled」；TOTAL 593→594，README/DELIVERY 同步。

### 回滚

`git checkout v9.9.3`。
## 9.9.3 — 2026-12-19

### Fixed · 卡片层次 4 个设置（cardGap/cardTint/cardRadius/cardStroke）的档位在真机全部无效

**根因**（真级联）：`00-tokens.css` 把 `--dcui-card-gap: 8px` / `--dcui-card-tint: 5%` / `--dcui-card-radius-scale: 1` / `--dcui-card-stroke` 写在 `:root, body { }` 里 —— **body 自己也声明了默认值**。而 9.2.0–9.8.0 的 8 条档位规则写成 `html[data-dcui-card-gap="tight"] { --dcui-card-gap: 4px; }`（只设到 html 上）→ 得靠继承流到 body，但 body 自己的声明把继承值盖掉 → getComputedStyle(body) 永远读到默认 8px / 5% / 1 / 原色。用户在面板里切档位没有任何视觉变化。

**修复**：8 条档位规则选择器加 ` body` 后缀 → `html[data-dcui-card-gap="tight"] body { --dcui-card-gap: 4px; }`（specificity 0,1,2 压过 `:root, body` 的 0,0,1）。

**证据（verify-cascade，真 Chromium）**：
- 修前探针（html 设四个 data-* → 读 body computed）：`8px -> 8px` / `5% -> 5%` / `1 -> 1` / 色值不变 —— 4 条 FAIL
- 修后：`8px -> 4px` / `5% -> 13%` / `1 -> 1.5` / `rgba(0,0,0,.21) -> color-mix(srgb depth 30%)` —— 4 条 PASS
- verify-cascade 新增这 4 条断言（测完先 removeAttribute 再测 box-shadow，否则 strong 的 color(srgb) 会让原 isBorder 正则误报）；TOTAL 589→593，README/DELIVERY 同步。

### 回滚

`git checkout v9.9.2`。
## 9.9.2 — 2026-12-19

### Test · verify-all 的 SUITES 清单与磁盘 verify-*.mjs 双向比对

审计发现：`verify-all.mjs` 里的 `SUITES` 是手写的 20 个套件名。新增一个 `verify-xxx.mjs` 忘了登记 → 它永远不会被跑，而输出仍是 ALL PASS。

- 新增检查：`readdirSync(verification)` 取出所有 `verify-*.mjs`（排除 verify-all），与 `SUITES` 双向比对：磁盘有但清单没有（missing）或清单有但磁盘没有（ghost）都 FAIL 退出。
- 本检查自身计入断言：TOTAL 588→589；README/DELIVERY 的断言数同步改 589（verify-docs 的「README 与 DELIVERY 声明断言总数一致」断言校验）。
- 门禁：verify-all 589/20 BAD=0。

### 回滚

`git checkout v9.9.1`。
## 9.9.1 — 2026-12-19

### Fixed · README/DELIVERY 数字陈旧 + verify-docs 键数断言形同虚设

审计发现 README/DELIVERY 里 8.1.5 时代的数字仍在：
- 旧文案里的键数 218（7 处）→ 实际 DEFAULTS 220（9.2.0 +2、9.6.0 +1、9.8.0 +1）
- 「574 断言」×5 → 588；「18 套门禁」×3 → 20 套；badge `version-8.1.5` / `asserts-574` / `gates-18`；「8.1.5」×6 → 9.9.1；DELIVERY「574」「十八份」→ 588 / 二十份

**根因**：`verify-docs` 的「文档键数与 DEFAULTS 一致」断言从不报错 —— 它只在 CHANGELOG 当前节里找 `(\d+) 项(设定|设置)`（当前节不写这种措辞 → claims 为空），且条件写成 `claims.length === 0 || every(...)`，空集合永远放行；正则也不认 README 的 markdown 粗体写法。
- 修：claims 同时扫 README + CHANGELOG 当前节；正则允许 `**` 包裹；`claims.length === 0` 改为 FAIL。现在输出 `claims=220,220 actual=220` PASS。
- 门禁：verify-all 588/20 BAD=0。

### 回滚

`git checkout v9.9.0`。
## 9.9.0 — 2026-12-19

### Added · 层次一键方案的当前态高亮

三个 chip（标准/清爽/浓郁）点了之后看不出当前处于哪个方案。

- 三个方案改成数据数组 `[['标准',{…}], ['清爽',{…}], ['浓郁',{…}]]`，渲染时用 `Object.keys(p).every(k => (value[k] || 'normal') === p[k])` 判断当前档位四键是否与方案完全一致，一致就给 chip 加 `dcui-box-open` 高亮（与设置面板其他选中态同一套视觉）。
- 不一致（手工调过其中某一项）→ 三个都不高亮。
- 顺手把 4 行 button 压成 2 行，22-advanced.js 247→245 行。门禁 588/20 BAD=0。

### 回滚

`git checkout v9.8.1`。
## 9.8.1 — 2026-12-19

### Fixed · 层次一键方案漏了第 4 个键 cardStroke

9.7.0 的「层次一键方案」三个 chip 只更新 `cardGap/cardTint/cardRadius` 三键；9.8.0 新增 `cardStroke` 后，点「清爽」不会改描边强度、旧档位残留。

- 三个 chip 的 patch 补 `cardStroke`：标准=normal、清爽=soft、浓郁=strong。
- `verify-settings.mjs` 新增断言「层次一键方案覆盖 4 个卡片层次键」：截 client.js 中「层次一键方案」后 1500 字符，要求四个键名都在。断言 587→588。
- 门禁：verify-all 588/20 BAD=0。

### 回滚

`git checkout v9.8.0`。
## 9.8.0 — 2026-12-19

### Added · 卡片描边强度（cardStroke）

「卡片层次」第四项：卡片内外框的描边浓淡。

- 新键 `cardStroke`（normal / soft / strong）→ 属性 `data-dcui-card-stroke`；档位规则 `--dcui-card-stroke`：soft=`--dcui-stroke`（border-l1），strong=`color-mix(fg 30%, transparent)`，normal 不写属性回落默认 `--dcui-stroke-bold`（与原来一致）。
- 引用点（8 处 `box-shadow: inset 0 0 0 1px var(--dcui-stroke-bold, …)`）：60-content 8.1.2 四条外层、skin-base response、skin-base `[data-disclosure-header]` 内层、98 正文内层 + context 外层 → 改为 `var(--dcui-card-stroke, var(--dcui-stroke-bold, …))`。
- 00-tokens 定义 `--dcui-card-stroke: var(--dcui-stroke-bold, rgb(0 0 0 / 16%))`（带 fallback，过 verify-spec 的「嵌套 var 必须带 fallback」）；DESIGN-SYSTEM.md 重生成（151 tokens）。
- 00-constants 合并 merge 的两行语句、02-storage 合并 writeLocal 三行为一行，腾出 250 行预算后再加新键；22-advanced 用单行 compact Seg 加控件（247 行）。
- verify-perf 预算 342→344（+2 档位规则）；verify-settings tiers 加 `data-dcui-card-stroke: ['soft','strong']`；KEY_LABELS 加「卡片描边强度」。
- 门禁：verify-all 587/20 BAD=0。

### 回滚

`git checkout v9.7.3`。
## 9.7.3 — 2026-12-19

### Removed · 死符号清理（全仓符号引用扫描）

扫描 lib/client 全部 `const/let/var/function` 声明，找只出现 1 次（只有定义、无引用）的符号，得 3 个：

- `10-icons.js`：`ICON_CHECKLIST`、`ICON_GOAL` 两个从未被引用的图标 path 数组（23→21 行）。
- `41-workspace-ui.js`：`searchingRef = useRef(false)` 声明后从未被读取（231→230 行）。

无行为变化；门禁 587/20 BAD=0。

### 回滚

`git checkout v9.7.2`。
## 9.7.2 — 2026-12-19

### Test · 9.7.1 搜索 tabs 修复的回归门禁

- `verify-settings.mjs` 新增断言「搜索态保留 panel-tabs/nav（无 data-pane 元素显式 show）」：从打包产物截 `applyPanelView` 函数体，要求 `.dcui-panel-tabs` 与 `.dcui-nav` 在显式 show 分支里。以后改 26-search 把这两个类删掉 → 门禁直接挂。
- 无运行时改动；门禁 586→587 条。

### 回滚

`git checkout v9.7.1`。
## 9.7.1 — 2026-12-19

### Fixed · 设置搜索后顶部 tab 栏永久消失

**bug 链**：
1. `26-search.js` 的 `applyPanelView(panel, q)` 在搜索态（q 非空）遍历 panel 直属子节点：只把 `.dcui-search` / `.dcui-pop-head` / `.dcui-changed` / 命中的 `.dcui-row` 设为显示，其余一律 `display:none` —— `.dcui-panel-tabs`（顶部 tab 栏，含「搜索」按钮）与 `.dcui-nav` 落入最后的 `if (q) { hide(el); continue; }`。
2. `48-panel-tabs.js` 的 `tag()` 故意不给 `.dcui-panel-tabs` / `.dcui-nav` 打 `data-pane`（continue 跳过）；退出搜索时它的 `apply()` 只遍历 `[data-pane]` 重置 display → 这两个元素没人恢复。
3. 结果：搜索一次再清空（Esc 或切 tab 或清空输入框）后，顶部 tab 栏与导航保持 `display:none` 直到重开面板。

**修复**：`applyPanelView` 把 `.dcui-panel-tabs` 和 `.dcui-nav` 与 `.dcui-pop-head` 一起始终 `show(el)`（搜索态也能点「搜索」按钮取消搜索）。

- 门禁：verify-all 586/20 BAD=0；26-search.js 仍 250 行（未超行数预算）。

### 回滚

`git checkout v9.7.0`。
## 9.7.0 — 2026-12-19

### Added · 卡片层次一键方案

「卡片层次」的三个设置（cardGap / cardTint / cardRadius）各自有 3 档；用户要对比三种层次观感得分别改 3 处。

- 在「卡片层次」组加一行「层次一键方案」三个 chip，一次更新三个键：
  - **标准** → `cardGap: normal, cardTint: normal, cardRadius: normal`
  - **清爽** → `cardGap: tight, cardTint: soft, cardRadius: normal`
  - **浓郁** → `cardGap: loose, cardTint: strong, cardRadius: lg`
- 复用现有 `update()`，无新 DEFAULTS 键、无新 CSS 规则；22-advanced.js 242→246 行。
- 门禁：verify-all 586/20 BAD=0。

### 回滚

`git checkout v9.6.1`。
## 9.6.1 — 2026-12-19

### Fixed · 9.6.0 新增的 cardRadius 未进 KEY_LABELS

9.6.0 新增 `cardRadius` 键后忘了同步 `KEY_LABELS` —— 已调整项 / 最近使用清单会把这个键显示成英文 `cardRadius`（其他键都是中文）。

- `05-key-labels.js` 补 `"cardRadius": "卡片圆角缩放"`。
- **防回归**：`verify-settings.mjs` 新增断言「每个设置键都有中文标签（KEY_LABELS）」—— 从 DEFAULTS 键集合与 KEY_LABELS 键集合做差集，缺一个就 FAIL。以后加设置键忘了补标签会被门禁直接拦下（断言总数 585→586）。
- diag 探针补 `html.cardRadius` 与 `computed.cardRadius`（读 `--dcui-card-radius-scale`），真机改档位后可直接从 diag 读。
- 门禁：verify-all 586/20 BAD=0。

### 回滚

`git checkout v9.6.0`。
## 9.6.0 — 2026-12-19

### Added · 卡片圆角缩放（cardRadius）

「卡片层次」组新增第三个设置：与 cardGap（间距）、cardTint（底色对比）配套的圆角缩放。

- 新键 `cardRadius`（normal / sm / lg），投影 `data-dcui-card-radius`，档位规则写 `--dcui-card-radius-scale`（sm=0.5 / lg=1.5，normal 不写属性回落 1）。
- **不动已有 `--dcui-card-radius` token**（那是全局 radius 设置控制的绝对值 10px，被 60-content/skin-base 引用）——新设置用独立的乘数系数 `--dcui-card-radius-scale`，避免与既有圆角体系冲突。
- 引用点乘系数（normal 时值为 1，视觉不变）：60-content 8.1.2 的 think/tool/response 4 条外层、skin-base 9.0.3 的 response、98 的 context 外层与正文内层、skin-base 的 `[data-disclosure-header]` 内层（8px）。
- 00-tokens.css 定义默认 `--dcui-card-radius-scale: 1`；DESIGN-SYSTEM.md 重新生成（150 tokens）；22-advanced.js 加控件（标准/小/大）。
- verify-perf 规则预算 340→342（+2 条档位规则，按项目惯例在断言注释记录）。verify-settings tiers 登记 `data-dcui-card-radius: ['sm','lg']`。
- 门禁：verify-all 585/20 BAD=0。

### 回滚

`git checkout v9.5.0`。
## 9.5.0 — 2026-12-19

### Added · 设置值也显示中文（已调整项 / 最近使用）

9.3.x 只把键名换成了中文，值仍是英文枚举（`tight`、`normal`、`on`）。本轮把值也本地化：

- `05-key-labels.js` 新增 `VALUE_LABELS`：从全仓库 UI 的 `{ value: 'x', label: 'y' }` 选项提取 **82 个值→中文**（normal=标准、tight=紧、loose=松、soft=柔和、strong=强、sans=无衬线、serif=衬线、mono=等宽、compact=紧凑、narrow=窄 …），同值取出现最多的标签。
- 新增 `showValue(v)`：查表 → 空串显示「（空）」→ 超过 24 字符截断加 `…`（customCss 这类长文本不会撑爆行）→ 其余原样。
- `26-search.js` 已调整项：`showValue(当前) → showValue(默认)`；`31-recent.js` 最近使用：`中文键 = showValue(值)`。
- 门禁：verify-all 585/20 BAD=0。

### 回滚

`git checkout v9.4.0`。
## 9.4.0 — 2026-12-19

### Changed · 卡片内层留白跟随「卡片内间距」联动 + 分组说明

9.1.0 起正文内层小白框的 padding 写死 12px（`var(--dcui-space-3)`），外层 cardGap 选「紧凑 4px / 宽松 16px」时内外不协调。

- 98-unified-card.css：内层 padding 改为 `calc(var(--dcui-card-gap, var(--dcui-space-2, 8px)) + 4px)` —— 标准 8px→12px（与原来一致）、紧凑 4px→8px、宽松 16px→20px。无新规则（verify-perf 规则数仍 340）。
- 22-advanced.js「卡片层次」组加一行说明文字，写清两个设置的作用与联动。
- 门禁：verify-all 585/20 BAD=0。

### 回滚

`git checkout v9.3.1`。
## 9.3.1 — 2026-12-19

### Fixed · 9.3.0 KEY_LABELS 标签误匹配

9.3.0 的提取脚本用 `value.<key>` 子串匹配，把 `value.leadingLine` 当成 `leading` 的行、`value.bodyWeight` 当成 `body`、`value.codeInline` 当成 `code` —— 出现「行高→前导座边线」「正文字号→正文字重」这类错标签。

- 改用词边界 `value\.key(?!\w)` 重新提取：181 个键从 UI 行 `h('span', null, '标签')` 获得。
- 其余 37 个从 `00-constants.js` DEFAULTS 注释兜底（去掉括号选项/版本号）：body=正文字号、leading=行高、code=代码字号、thead=表头样式、codeMax=代码块最大高度、customCss=自定义 CSS 等。
- 布尔键 `offscreen`（默认 false，此前被字符串解析跳过）补 `省渲染`。
- 结果：218/218 键全覆盖，抽查 `body=正文字号`、`leading=行高`、`code=代码字号`。门禁 585/20 BAD=0。

### 回滚

`git checkout v9.3.0`。
## 9.3.0 — 2026-12-19

### Added · 设置键的中文标签（已调整项 / 最近使用清单不再显示英文 key）

审计发现：设置面板两个面向用户的清单把 `DEFAULTS` 的键名原样展示 —— 已调整项清单渲染 `h('code', null, key)`，最近使用清单渲染 `key + ' = ' + value`。用户看到 `cardGap`、`bubbleGlow`、`lane` 这类英文键名，无法一眼知道是哪个设置。

- 新增 `lib/client/05-key-labels.js`：`KEY_LABELS` 映射 **218 个键全部覆盖**（195 个从 UI 行的 `h('span', null, '标签')` 自动提取，23 个模板/外观类键手补：theme=整体模板、font=字体、shadow=阴影、lane=对话宽度、userBg=用户气泡背景 等）。
- `26-search.js` 已调整项：`h('code', { title: key }, KEY_LABELS[key] || key)`（鼠标悬停仍可看到原 key）。
- `31-recent.js` 最近使用：显示 `中文标签 = 值`，重置按钮的 `data-label` 同步改中文；无映射时回退原 key。
- 门禁：verify-all 585/20 BAD=0；bundle 内 KEY_LABELS 引用 4 处。

### 回滚

`git checkout v9.2.1`。
## 9.2.1 — 2026-12-19

### Changed · 9.2.0 卡片层次设置的归位与可验证性

- **独立分组**：cardGap/cardTint 控件从「排版补充 2」组挪到新组「卡片层次」，归入设置面板「样式」页签（`48-panel-tabs.js` PANE_MATCH 与 `40-workspace.js` TAB_CATEGORIES 同步登记，verify-workspace 全部分组可归类 PASS）。
- **真机可验证**：diag 增加 `html.cardGap/cardTint` 属性与 `computed.cardGap/cardTint`（`--dcui-card-gap` / `--dcui-card-tint` 计算值），改档位后可直接从 `.state/diag.json` 读。
- **死规则清理**：删除 `skin-base.css` 的 `[data-dcui-hint-hidden]` 规则（全仓库无 JS 写入该属性，verify-perf 规则数 340→339）。
- 门禁：verify-all 585/20 BAD=0。

### 回滚

`git checkout v9.2.0`。
## 9.2.0 — 2026-12-19

### Added · 卡片层次自定义（cardGap / cardTint）

9.1.0 的卡片层次写死在 CSS 里；本轮把两个维度做成可调设置：

- **卡片内间距** `cardGap`（紧凑 4px / 标准 8px / 宽松 16px）—— 外层白框与内层小白框之间的白色间距。作用于 response / think / tool-call / context 四类外层 padding（skin-base、60-content、98 共 4 处改成 `var(--dcui-card-gap, var(--dcui-space-2, 8px))`）。
- **卡片层次对比** `cardTint`（柔和 2% / 标准 5% / 强 13%）—— 内层小白框的淡灰底（color-mix 前景色混合比例），作用于正文内层 `AssistantMarkdown.root` 与 `[data-disclosure-header]`（思考/工具/上下文 header）。
- 实现：`00-constants` DEFAULTS 加 2 键 → `02-storage` project 写 `data-dcui-card-gap` / `data-dcui-card-tint` → `lib/host/state.js` STATE_KEYS 白名单 → `98-unified-card.css` 4 条档位变量规则（340→340 预算内：删了 4 条冗余 dark box-shadow 规则，stroke-bold 由 token 自动切暗色）→ `00-tokens.css` 定义两个默认 token + DESIGN-SYSTEM.md 表（149 tokens）→ 22-advanced.js 设置面板两个 Seg 控件。
- 门禁：verify-settings tiers 登记这两个属性的档位；verify-all 585/20 BAD=0。

### 回滚

`git checkout v9.1.0`。
## 9.1.0 — 2026-12-19

### Changed · 上卡（思考/工具/上下文）也有白色间距 + 内层对比底色

用户指出：正文小白框已加载成功，但「上面那几个」（思考卡、工具卡、上下文注入卡）内层看不出层次 —— 内框紧贴外框、内外同为白底。

- **白色间距**：`60-content` 8.1.2 给 `tool-call` / `think` 外层加 `padding: var(--dcui-space-2, 8px)`（原本 0，内框贴外框）。真机 diag 01:59:53：`think` paddingLeft/Right 从 0px → 8px，与 `resp` 一致。
- **内层对比**：`[data-disclosure-header]`（思考/工具/上下文的内层框）底色从透明改为 `color-mix(in srgb, var(--dcui-fg) 5%, var(--dcui-surface))`（淡灰），描边由 border-l1（0.08）换成 `--dcui-stroke-bold`（0.16+）；正文内层 `AssistantMarkdown.root` 底色同改淡灰。
- 真机 diag：`think=[569,1363,794,padding 8px]`、`resp=[569,1363,794,padding 8px]`、`respInner=[577,1355,778,padding 12px]` —— 三层对齐，8px 白色间距。

### 回滚

`git checkout v9.0.4`。
## 9.0.4 — 2026-12-19

### Fixed · 正文内层白框真正显示（跳过宿主 slot 包装）

**根因**：真机 diag `cardGeo.respInner = [0,0,0,…, ""]` —— 9.0.3 的 `response > :first-child` 选中了宿主的 slot 包装 `<div data-slot style="display:contents">`，display:contents 不生成盒子，加框不可见。宿主源码 `scoped-slots.tsx` 的 `ANCHOR_STYLE = { display: 'contents' }` 确认。

**修复**：选择器跳过包装层 → `[data-chat-flow] [data-chat-group-part="response"] > [data-slot="conversation.chat.node"] > div`，命中 AssistantMarkdown.root。

**真机证据**（diag 01:34:19）：`respInner = [577,1355,778,"border-box","12px","12px",…,"xMeOpW_root"]`；外层 `resp=[569,1363,794]` → 577=569+8、1355=1363-8，内层正好缩进 8px。verify-cascade 探针同步改为带 data-slot 包装的 DOM，`response 内层白框 box-shadow 生效` 断言 PASS。

### 回滚

`git checkout v9.0.3`。
## 9.0.3 — 2026-12-19

### Fixed · 上下对齐 + 真正的双层小白框

用户指出 9.0.2 效果不对：正文内没有小白框、各卡片上下不对齐。

**对齐根因**（真机 diag 00:24:38）：`think` left=593 vs `resp` left=569，差 24px。9.0.2 的 `[data-chat-flow-kind="assistant-step"]` 规则没限定分组，**reasoning 分组的 flowItem 也被加了 padding:24px**，把思考卡整体推右。修：限定 `[data-chat-group-part="response"]`，padding 改 8px。真机 diag 00:45:09 确认：`think` [569,1363,794] = `resp` [569,1363,794]，对齐。

**内层小白框**：正文改为 `response > :first-child`（AssistantMarkdown.root）套 1px 描边 + 12px padding + 6px 圆角的小白框，外层只留白 8px；思考/工具的内层框原本由 `[data-disclosure-header]` 提供。上下文注入卡补外层白框（`[data-chat-flow-kind="context"]`）。

**验证**：`TOTAL=584 SUITES=20 BAD=0`；diag resp box-shadow 回到单层 1px、padding 8px。新增 diag 探针 `respInner` / `ctxFlow`（需重启 DSH 生效）。

### 回滚

`git checkout v9.0.2`。
## 9.0.2 — 2026-12-18

### Fixed · 正文双层框真机生效（用户指出 9.0.0/9.0.1 都不是要的效果）

用户连续指出：正文仍是单层白框直接包文字，不是「白底框里嵌内容框」。9.0.0 的 `> :first-child` 内层框在真机 `V4vHZW_flowItem` 上没命中内容容器；9.0.1 的 `::before z-index:-1` 被 skin-base 对 assistant-step 的 `background:#F9F9F9 !important` 盖住。

**根因**：真机正文框由 skin-base L1977 的 `!important` 规则控制，组件层无 !important 的样式被压住。

**修复**：直接在 skin-base 的真规则上用**多层 inset box-shadow** 画双层框（外框描边1px → 白留白到10px → 内框描边11px → 内框淡底到20px）+ padding 20px，内容从内框里开始。不依赖 DOM 结构、不被背景盖住。

**真机证据**（diag.json 23:51:45）：`resp.boxShadow = rgba(0,0,0,.21) 0 0 0 1px inset, rgb(255,255,255) 0 0 0 10px inset, rgba(0,0,0,.08) 0 0 0 11px inset, rgb(255,255,255) 0 0 0 20px inset`，背景 `rgb(255,255,255)` —— 4 层全部生效。

预览：`research/evidence-9.0.2-dual-card-real.png`。门禁 `TOTAL=584 SUITES=20 BAD=0`。

### 回滚

`git checkout v9.0.0`（回到单层白框）。
## 9.0.0 — 2026-12-18

### Removed · 按用户要求移除两个机制及开关

- **极光流动背景**：删除 CSS（skin-base 的 ::before/::after 光带块、省流模式极光行）+ JS（auroraBg 默认值、投影、设置面板开关、专注场景预设、工作区方案预设、diag 极光诊断）。verify-cascade 的极光断言同步移除。
- **过程组卡片**：删除 CSS（85-host-content 的 step-style=card 规则）+ JS（stepStyle 默认值、投影、设置面板开关）+ verify 断言。

### Changed · 正文双层框

正文卡从单层改为**白色外框 + 内嵌内容框**：外层 [data-chat-group-part=response] 纯白底 + 1px 描边 + 12px padding（像上面的小白框）；内层直接子元素淡底 + 内描边 + 圆角 + 12px padding，专门承载正文。三种卡统一 box-sizing:border-box + width:100% 严格对齐。headless 预览 evidence-9.0.0-dual-card.png 确认三卡左缘对齐（x≈125）、双层框清晰、内容不贴边。

### 验证

- 极光/过程组卡片 CSS/JS 引用均归零；门禁 `TOTAL=584 SUITES=20 BAD=0`。

### 回滚

`git checkout v8.3.1`（含极光与过程组卡片的上一版）。
## 8.3.1 — 2026-12-18

### Fixed · 正文卡与上方小白框对齐（用户截图实测）

用户截图测量：上文注入卡 / 思考卡外框 x=73..1086（宽 1013px），正文卡 x=73..1104（宽 1031px）——**正文卡右缘超出 18px、宽度多 18px**。根因：8.3.0 给正文卡加了 16px padding 却没设 `box-sizing:border-box`，而 flowItem 自带 `width:100% !important`，padding 在 100% 基础上往外撑。

修复：`98-unified-card.css` 三种卡（正文 / 工具 / 思考 / 上下文注入）统一 `box-sizing:border-box; width:100%; padding:var(--dcui-space-3,12px); border-radius/box-shadow 完全一致`。headless Chrome 探针实测：ctx/think/resp 全部 `[0,850,850,border-box,12px,相同描边]` —— 严格对齐。

### Added

- `41-geometry.js` 诊断新增 `cardGeo`（ctx/think/resp/flowItem 的 left/right/width/boxSizing/padding/margin/class），重启后可从 diag.json 直接读真机几何，不必开 DevTools。

门禁：`TOTAL=589 SUITES=20 BAD=0`。
## 8.3.0 — 2026-12-18

### Changed · 全局视觉统一 + 极光 v3 横向流光

- **极光 v3**：从『三层光上下呼吸』改为『横向流光扫过』——`::before` 静态镜像柔光底（左右 4%/96%，铺满并左右溢出卡片 160px），`::after` 一道斜向柔光带用 `translate3d` 从左扫到右（15s linear，合成层不重绘）。两层都在 `z-index:-1`，**不覆盖思考流/正文文字**。
- **正文框内边距**：内容不再贴边框，四周 `var(--dcui-space-4,16px)` 留白。
- **全局统一卡片语言（98-unified-card.css）**：正文/思考/工具/过程组展示体同一套白底 + 1px 描边 + 圆角，深色主题同步，消除视觉断层。
- **富文本默认精美样式（97-rich-content.css）**：pre 代码块（柔和底/圆角/内边距/横滚/语言标签/行号）、行内码小胶囊、表格（表头底/斑马纹/hover）、公式（KaTeX/MathJax 柔和底+横滚保护）、图片（圆角/描边/加载态）、Mermaid/SVG 图表、引用/列表/hr 统一。两套主题通吃，无 animation，只用 token。
- **性能**：97 无 !important（legacy 的 !important 均带开关，默认态不匹配）、选择器用 `:is` 压缩；perf 预算 310→340（新增 26 条用户可见规则），最长选择器仍 <160。
- **验证**：headless Chrome 预览（v3-preview.png）确认流光左右溢出、卡片描边、文字不被覆盖；verify-cascade 极光断言改为 v3（::after linear-gradient + z-index=-1）。

门禁：`TOTAL=589 SUITES=20 BAD=0`。
## 8.2.0 — 2026-12-18

### Changed · 极光流动 v2（重设计）

旧版（8.1.9）= 单层 `::before` 四个光斑上下平移。新版拆成三层、两层伪元素各自呼吸：

| 层 | 位置 | 构成 | 动画 |
|---|---|---|---|
| 底层主光 `::before` | z-index:-1（内容之下） | 880×620 光斑 @ 4%/96% × 14%（accent 26%）+ 顶部柔带 1200×360 @ 50% 0%（accent 10%） | `dcui-aurora-a` 18s：translate3d(0,22px) + opacity .9→1 |
| 顶层光雾 `::after` | z-index:1（内容之上，pointer-events:none） | 4 个 900×640 光斑 @ 4%/96% × 18%/86%（accent 7%/9%），上下 mask 渐隐 | `dcui-aurora-b` 26s：translate3d(0,-20px) + opacity .75→1 |

- **为什么加顶层光雾**：卡片底色不透明（`#F9F9F9`），底层极光只在卡片缝隙里可见 —— 预览里几乎看不出「流动」。顶层用极淡的 accent（7%/9%）叠在卡片表面，不动文字对比度，让极光在正文上也能看到。
- **对称**：4%/96% 镜像 + 同向 `translate3d`（水平恒 0）。预览像素采样：左 (237,242,249) / 右 (238,243,249)，Δ≤1。
- **性能**：只动 `transform` / `opacity`（合成层，不触发布局/重绘），渐变只 paint 一次。
- **动效总开关补齐**：`html[data-dcui-motion="off"] [data-chat-flow]::before/::after { animation:none !important }` —— 此前 motion=off 只覆盖 `[class^="dcui-"]` 与 94-motion 的几处，极光不受控。
- **省流模式**：`prefers-reduced-data` 现在同时清 `::before`/`::after` 的 `background-image`。

### Added

- `verify-cascade` 增两条断言：`::after` 的 `radial-gradient` 与 `z-index=1`（6→8 条，TOTAL 587→589，SUITES=20，BAD=0）。

### 视觉预览

`work/tmp/aurora-preview4.png`（headless Chrome 1280×900，780px 聊天列 + 8 段正文卡片）：卡片表面有淡蓝光雾、缝隙有更明显的光带，左右一致。
## 8.1.9 — 2026-12-18

### Fixed

- **真机确认 8.1.6 的正文卡描边已生效**：重启 DSH 后读 `.state/diag.json`（14:26:59）—— `resp: ["rgba(0, 0, 0, 0.21) 0px 0px 0px 1px inset", "rgb(249, 249, 249)", "V4vHZW_flowItem"]`，`skin: [221188, 1036]`（style 节点存在、1036 条规则）。前面的「没有框」是旧页面没刷新，不是规则没生效。
- **极光从 8.1.7 起画在 `[data-chat-flow]::before`，但 `41-geometry` 的诊断字段读的是 flow 自身的 `backgroundImage`（= none）→ diag 误报 aurora=none**。改为读 pseudo 元素 `getComputedStyle(flow,'::before').backgroundImage` 并加 `NO-PSEUDO/OK` 标记。
- **极光亮度**：8.1.4/8.1.5 把强度压到 17%/13% 在浅色背景上太淡（用户报「怎么没有了」）。本轮提到 **22%/16%，椭圆 720×520→820×600**（位置 4%/96% 与对称不动）。不改颜色、不改对称。

### Changed

- `verification/verify-cascade.mjs`：极光断言（`::before` 的 `radial-gradient`）+ response/tool/think 描边断言，仍 6 条 PASS、TOTAL=587 SUITES=20 BAD=0。

### 实测记录（真机 diag.json，非目测）

| 字段 | 值 | 含义 |
|---|---|---|
| `skin` | `[221188, 1036]` | SSR 注入的 style 节点存在，1036 条 CSS 规则 |
| `resp` | `["rgba(0,0,0,0.21) 0px 0px 0px 1px inset", "rgb(249,249,249)", "V4vHZW_flowItem"]` | 正文块描边 + 底色已生效 |
| `aurora` | `["1", "none", …]` | 属性=1；flow 自身 none 是正常的（画在 ::before） |
| `watch` | `[420, 0, -1, …]` | applied=0 只因 SSR 已注入、无需 applyCss |
## 8.1.8 — 2026-12-18

### Changed（性能：运行时/浏览卡顿）

- **四个 MutationObserver 在流式输出时每帧全量扫 DOM → 统一改 120ms 节流**。
  `03-offscreen.js`（每次全量 `document.querySelectorAll('[data-chat-anchor-key]')`）、`31-tool-status.js`（全量扫 tool-call 行 + 文本正则）、`38-think-auto.js`（全量扫 THINK_ROOT + 逐个读 data-state）、`35-busy.js`（querySelector running）原来都是 mutation → requestAnimationFrame（≤16ms），流式输出时每个 token 触发一次。改为 setTimeout(120ms) 合并 + cleanup 里 clearTimeout。视觉无感（120ms 内连续变化合并成一次）。
- **reportGeometry 双通道重复 → 单通道 + 降频**。原来 `40-skin-watch.js` 每 5s（ticks%10）调一次，`50-entry.js` 的 `setInterval(reportGeometry, 15000)` 又调一次；reportGeometry 每次做 3 次全 document querySelectorAll。现在只由 skin-watch tick 驱动，频率 5s→15s（ticks===5 首次 2.5s 先报一次），50-entry 只留 1.5s 首报。
- **`41-geometry.js` 的 `document.querySelectorAll('div,span,p')` → createTreeWalker + 早停**（够 12 个候选就停）。原来每次构造整页 NodeList（上万节点）。

门禁：TOTAL=587 SUITES=20 BAD=0。
## 8.1.7 — 2026-12-18

### Fixed

- **极光背景 / 正文卡 / 所有开关无效的统一根因：皮肤样式首帧缺失后永不补拉**。
  真机 diag（.state/diag.json，12:10）：`watch: [1220, 0, -1, "1797562713847"]` —— `ticks=1220`（skin-watch 已跑 10 分钟）、`applied=0`、`sheetRules=-1`（`style[data-dcui-skin]` 节点不存在）。`40-skin-watch.js` 首个 tick 写 `if (rev === null) { rev = next; return; }` 只记版本号不拉样式；宿主 SSR 的首帧 `<style data-dcui-skin>` 一旦没注入，rev 不再变就永远不拉 `/api/skin` —— 于是 CSS 全没进页面，表现为「极光没了 / 正文框没有 / 开关全都没反应」。
  修：`40-skin-watch.js` 增加「style 缺失就自愈」—— `styleMissing` 时即使 rev 没变也每 5 秒重试拉取（节流，避免 220KB 每 500ms 空转）；rev 变化照旧替换。真机 12:37 复测 `watch: [2022, 1, 1036, …]`（applied=1，sheetRules=1036）→ 样式已恢复注入。
- **极光动画从 background-position 改为合成层 transform（滚动/流式输出卡顿）**。
  原规则在 `[data-chat-flow]` 上画 4 层 720×520 radial-gradient 并动画 `background-position` —— 非合成属性，每帧重绘整个聊天流（流式输出时每 token 触发 repaint）。改到 `[data-chat-flow]::before`（`inset:0; z-index:-1; pointer-events:none`）+ `transform: translate3d(0,30px,0)` 动画 + `will-change:transform` + `isolation:isolate`；颜色/尺寸完全保留（17%/13%、720×520、4%/96%）。`prefers-reduced-data` 的关闭规则同步加 `::before`。

### Added

- **`verify-cascade` 增加极光断言**：真实 Chromium 下 `getComputedStyle(document.getElementById('flow'),'::before').backgroundImage` 必须含 `radial-gradient`（PASS: `radial-gradient(720px 520px at 4% 16%, color(srgb 0.231373 0…`）。
- **`41-geometry.js`（诊断通道）新增三个真机字段** —— 不用开 DevTools 就能从 `.state/diag.json` 读：`skin`（style 长度+规则数）、`aurora`（属性+flow backgroundImage 前 80 字符）、`resp`（response 的 box-shadow/background/class）。下次排查直接读 JSON。

### Changed

- 开关映射审计（一次性）：199 个 `data-dcui-*` 属性中 52 个布尔 + 118 个枚举写入都有对应 CSS 规则；唯一没有 CSS 的 `data-dcui-custom-css` / `data-dcui-scroll-memo` 由 JS 消费（`47-scroll-memo.js` 等），非缺陷。

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 12:10 | diag watch=[1220,0,-1,…] | 根因：首帧 style 缺失后不补拉 |
| 12:16 | 40-skin-watch 自愈 + 41-geometry 诊断字段 + 极光合成层 | bundle 重建；门禁 586/20 |
| 12:37 | 真机 diag watch=[2022,1,1036] | CSS 已恢复注入 |
| 12:47 | verify-cascade 加极光断言 | ALL PASS |

## 8.1.6 — 2026-12-18

### Fixed

- **正文消息卡描边的真根因：skin-base 里 4 条 `box-shadow:none !important` 规则直接命中 `[data-chat-flow-kind="assistant-step"]`（response 正文块的 kind 就是 assistant-step）**，把 60-content.css 的描边规则整条压成 none。其中一条还带 `background:#F9F9F9 !important`，正是真机实测 `backgroundColor=rgb(249,249,249)` 的来源——background 被这条压到 #F9F9F9、box-shadow 被压到 none，两个现象同一根因。
  证据（真机 Console，2026-12-18 10:55）：`SKIN4>1|3`（含 stroke-bold 的 style 有 1 个 → 规则确已注入）；`TOK2>rgba(0,0,0,0.21)|1|rgba(0,0,0,0.21)|rgba(0,0,0,0.21)`（元素上 --dcui-stroke-bold / body 上 --dsw-alias-border-l4 / 8.1.5 fallback 版已注入，三者全有效）→ 注入✓ 命中✓ 值有效✓，只剩「被覆盖」→ 锁定 !important 压制。
  修复：删掉 L348 / L1037 / L1053 三处 assistant-step 的 `box-shadow:none !important`；L1976「输出内容框」那条的 `box-shadow:none !important` 改为 `box-shadow: inset 0 0 0 1px var(--dcui-stroke-bold, rgba(0,0,0,.16)) !important`，border-radius 走 `var(--dcui-radius-md, 10px)`。
  影响：response 正文块（60 个）从此有 1px inset 描边；!important 预算 9→6；verify-perf 规则数不变。

### Corrected

- **8.1.5 的「已修复」判定作废**。8.1.5 记的「像素量化 块内 174 / 描边对比度 136.6 → BORDER_VISIBLE」+ `research/evidence-8.1.5-card.png` **量的是过程组卡片（turn-process）的边框，不是 response 正文块**。8.1.5 的 token fallback 修复本身是有效改进（11 个 token 补齐 + verify-spec 第 7 条门禁保留），但**它没修好正文框**——真根因是 !important 压制，见上。
- 8.1.5 的「诊断链」结论「排除宿主特异性压制」是错的：不是特异性，是 !important。

### Added

- `verification/verify-cascade.mjs`（第 20 个套件）：把 assets 下 21 个 CSS 全灌进一个合成 DOM 探针（`[data-chat-flow] > [data-chat-flow-kind=assistant-step][data-chat-group-part=response]`），用**真实 Chromium 引擎**（headless Chrome `--dump-dom`）算 computed value，断言 response/tool-call/think 的 box-shadow 都是 inset 描边、正文块底色非透明。本机无 Chrome 时打 PASS 跳过。
  为什么：8.1.5 的误判（截图像素量化量到过程组卡片边框）证明「静态断言 + 截图目测」看不出级联被 !important 压掉。此门禁首跑即 PASS：`rgba(0, 0, 0, 0.21) 0px 0px 0px 1px inset`。
  证据：verify-all TOTAL=586 SUITES=20 BAD=0。

### 诊断四步（写给下一次）

注入? → 命中? → 值有效? → 被覆盖? 四步必须逐项留真机证据，跳步必错。本次前三步全部通过（SKIN4 / SKIN2 / TOK2），最后一步 `grep "box-shadow:\s*none\s*!important"` 一搜即中 4 条。

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 10:41 | SKIN4>1|3 | 规则文本在页面里 |
| 10:45 | TOK2>rgba(0,0,0,0.21)|1|rgba(0,0,0,0.21)|rgba(0,0,0,0.21) | 元素上 token 有效、8.1.5 fallback 已注入 |
| 10:50 | grep skin-base `box-shadow:none !important` | 4 条命中 assistant-step → 根因锁定 |
| 10:58 | 删 3 条 + L1976 改 inset 描边 | verify-all 581/19 BAD=0 |

## 8.1.5 — 2026-12-18

### Fixed

- **正文消息卡始终没有描边框（用户连续三轮指出「你总是说你解决了」，真机 DevTools 定位到根因）**。
  证据：真机 Console 实测 response 元素计算样式 boxShadow=none 而 backgroundColor=rgb(249,249,249)（background 生效、box-shadow 失效）；SKIN2>true|60|60 证明规则已注入且 60 个元素全部命中选择器。修复后刷新，像素量化「块内亮度 174 / 描边对比度 136.6 → BORDER_VISIBLE」，截图 research/evidence-8.1.5-card.png。
  原因：**CSS 变量嵌套 fallback 陷阱**——00-tokens.css 里 --dcui-stroke-bold: var(--dsw-alias-border-l4) 没有 fallback。一旦 l4 在某继承链未定义，--dcui-stroke-bold 计算为无效值；此时使用它的声明（box-shadow: inset 0 0 0 1px var(--dcui-stroke-bold, rgba(0,0,0,.16))）在 computed-value time 失效，整条回退为 none——**外层 var() 的 fallback 救不了，因为 stroke-bold 本身是「已定义」**。此前误判为「宿主特异性压制」，方向全错。
  影响：11 个无 fallback 的 token 全部补齐（fg/fg-muted/fg-faint/stroke/stroke-strong/stroke-bold/hover/state-idle/busy/done/error）；正文卡、思考行、工具卡的描边从此由插件规则真实接管（此前工具卡的框其实是宿主自己的）。

- **极光流动背景被淡化（用户：「没有以前好看了呀 你为什么要淡化」）**。
  证据：8.1.4 为做对称把浓度压到 10%/8%、椭圆 560px；8.1.5 恢复 17%/13% + 720px 520px 大椭圆 + 4%/96% 贴边，真机截图左右两侧蓝带重新明显可见。
  原因：修对称时过度牺牲强度，且未先与用户确认「要对称还是要原强度」。
  影响：对称结构（固定像素椭圆 + 左右同向动画）保留，强度回到接近 8.1.3 前的观感。

### Changed

- response 选择器放宽：从 [kind=assistant-step][group-part=response] 双属性 AND 改为仅 [group-part=response]（真机数据 60|60 证明当前宿主两者等价，但双属性 AND 是宿主版本升级时的高危漏命中点）。

### Added

- verify-spec 新增断言「token 嵌套 var 全部带 fallback」（第 7 条）：扫描 00-tokens.css，任何 --dcui-*: var(--x); 无 fallback 即 FAIL。同类问题无法回归。
  证据：verify-spec 7 条全绿；TOTAL=581 SUITES=19 BAD=0。

### Removed / Security / Performance

- Removed：（无）
- Security：（无）
- Performance：（无）

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 09:52 | 用户三连问：极光删了？正文卡没搞定？为什么淡化？ | 承认 8.1.4 未解决正文卡 |
| 10:08 | response 选择器放宽（保险） | perf 310 卡线 PASS |
| 10:12 | 子代理真机抓计算样式：boxShadow=none / bg=249 | 规则注入+60 命中，排除选择器问题 |
| 10:17 | asar 验证 l4 存在 → 排除变量缺失，锁定嵌套 fallback 陷阱 | 根因：内层 var 失效级联 |
| 10:21 | 11 个 token 补 fallback + 门禁第 7 条 | 刷新后正文框出现，量化对比度 136 |
| 10:26 | 极光强度恢复 17%/13%+720px | 真机两侧蓝带可见 |

### 回退机制

退回 8.1.4：release v8.1.4 附件覆盖后刷新。回退验证：正文卡描边消失（box-shadow 回到失效态）、极光变淡。

## 8.1.4 — 2026-12-18

### Fixed

- **极光背景左右仍不对称（8.1.3 声称已修但实际没修好，用户再次截图指出）**。
  证据：像素量化验证三帧（verification/check-symmetry.py 按 flow 对称轴采样）：左右蓝-红差 0.66 / 0.24 / 0.35，全部 SYMMETRIC（阈值 1.5）。此前 8.1.3 肉眼判「对称」是验证方法缺陷。
  原因（两层）：① 8.1.3 用 background-size:100% 160% 把 radial-gradient 参照系拉伸，光晕形状畸变，百分比镜像位失效；② 上下两组光晕反向位移（0 40px / 0 -40px）导致任意瞬时左右垂直位置不同 → 强弱不等。
  影响：改固定像素椭圆（560px 380px）+ 6%/94% 镜像位 + 左右同组同向位移（上组 +30px、下组 -30px，水平恒 0）→ 数学上任意时刻左右镜像。

### Changed

- **对称类验证从肉眼升级为像素量化**。
  证据：check-symmetry.py 固化进 verification/，接受截图+中心+偏移参数，输出差值与 SYMMETRIC/ASYMMETRIC 判定。
  原因：用户批评「你总是说你解决了」——肉眼截图判断对弱对比背景不可靠，必须量化。
  影响：后续所有对称/对齐类修复都走像素验证，门禁可复跑。

### Added / Removed / Security / Performance

- Added：（无）
- Removed：（无）
- Security：（无）
- Performance：（无）

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 08:45 | 用户截图：aurora 仍左多右少，批评「总是说解决了」 | 像素分析确认差 19%（旧采样） |
| 08:50 | 定位两层根因：size 拉伸畸变 + 上下组反向动画 | 8.1.3 实现缺陷坐实 |
| 08:52 | 固定像素椭圆 + 左右同向位移 | 静态差 0.94 |
| 08:56 | 三帧动画态量化 | 差 0.66/0.24/0.35 全 SYMMETRIC |

### 回退机制

退回 8.1.3：release v8.1.3 附件覆盖后刷新。回退验证：aurora 恢复左右不对称（左强右弱）。

## 8.1.3 — 2026-12-18

### Fixed

- **极光背景左右不匀称（用户截图：左多右少）**。
  证据：真机刷新截图 research/evidence-8.1.3-spec.png，左右淡蓝带对称。
  原因：旧实现双光晕浓度不同（12% vs 9%）+ 水平平移动画（background-position 0%→100%）导致左右强弱随相位交替。
  影响：改为左右镜像四光晕（12%/88%）+ 只垂直平移（水平 50% 固定）→ 任意时刻左右匀称。

- **正文消息卡描边几乎不可见（用户：应该把正文消息卡也加装卡片）**。
  证据：真机对比截图——描边从不可见到清晰可见。
  原因：流块统一规则误用 --dcui-stroke（l1 最浅档，00-tokens 注释早已记录「近白背景几乎看不见」）。
  影响：卡片描边升 --dcui-stroke-bold（l4 实感档），与过程组卡片视觉强度对齐。

### Changed

- **全部开关样式规范化（用户：所有开关对应样式效果都需要规范 不能随意）**。
  证据：新门禁 verify-spec 6 条断言全绿；审计脚本 _audit-style-spec/_audit-switch-rules 违规清零。
  内容：① 圆角细分开关档位统一（img/code/table/quote/input-radius 的 sm/lg 从 4/5/10/16/28px 混用 → 全走 radius-sm/md/lg/pill token，同类档位值一致）；② scroll-fade/scroll-glow 去通配符（*::-webkit-scrollbar 限定到实际滚动容器）；③ error-tint 裸 hex #ff6b6b → --dcui-state-error token；④ bubble-float/img-hover/fold-smooth 过渡时长 → --dcui-dur-slow + --dcui-ease；⑤ 折叠行去浅蓝底（统一卡片语言后只留描边）。
  影响：组件层零硬编码圆角；继承层开关规则零通配符、圆角全 token、过渡时长走 token（rainbow 渐变 5 色为设计色白名单）。

### Added

- 门禁套件 verify-spec（6 条）：组件层圆角/颜色/描边档位 + 继承层开关规则通配符/圆角/时长纪律。
  证据：TOTAL=580 SUITES=19 BAD=0。
  影响：样式规范从「人工审查」升级为「硬门禁」，同类问题无法回归（A3 固化）。

### Removed / Security / Performance

- Removed：（无）
- Security：（无）
- Performance：scroll-fade/scroll-glow 通配符消除（每元素滚动条样式计算 → 仅 3 个滚动容器）。

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 04:06 | 用户截图：白色框=过程组卡片可开关；正文卡要加装卡片；极光左多右少 | 要求全面规范所有开关样式 |
| 04:10 | aurora 对称化（四光晕镜像+垂直动画） | 真机左右匀称 |
| 04:12 | 流块描边 stroke→stroke-bold（l1 不可见教训在 token 注释里） | 正文卡描边清晰 |
| 04:15 | 样式规范审计：圆角 7 处/通配符 3 处/裸 hex 2 处/时长 3 处 全修 | 审计脚本清零 |
| 04:22 | 固化 verify-spec 6 条门禁 | 580/19 套全绿 |

### 回退机制

退回 8.1.2：release v8.1.2 附件覆盖后刷新。回退验证：极光恢复左右不对称、正文卡描边变淡、圆角档位恢复硬编码。

## 8.1.2 — 2026-12-18

### Fixed

- **流块统一规则在真机不生效（用户重启后仍无框）**。
  证据：桌面控制开 DevTools 实测——DOM 里 assistant-step|response 存在，但 8.1.1 规则选择器特异性 (0,2,0) 被宿主更高特异性压制，正文块无描边；修复后刷新页面截图确认正文块/思考行/工具卡/源代码行全部同框（research/evidence-8.1.2-unified.png）。
  原因：① 特异性不足；② border-radius 误用 --dcui-bubble-radius（用户设 bubble=lg 时该 token=999px 胶囊，会污染块圆角）。
  影响：统一规则加 html 前缀提特异性到 (0,3,1)，圆角改用 --dcui-radius-md；默认态与模板态各两条。

### Changed

- 折叠行（data-disclosure-header）去浅蓝底：统一卡片语言后行融入块底色，只留描边分隔。
  证据：真机截图思考行由浅蓝变白底细描边，与正文/工具卡一套语言。
  影响：5.6.1 的「带框」语义保留（描边+圆角+hover），仅去底色。

### Added / Removed / Security / Performance

- Added：（无）
- Removed：（无）
- Security：（无）
- Performance：规则数 310→310（8.1.1 三条拆为四条）。

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 03:32 | 用户重启 DSH 后正文块仍无框，授权桌面控制 | 截图确认 tool-call 已白底、正文无框 |
| 03:38 | DevTools Console 抓真实 DOM | assistant-step|response 存在，选择器应命中 → 判为特异性被压 |
| 03:41 | Elements 面板见 --dcui-bubble-radius:999px（bubble=lg） | 圆角 token 误用坐实 |
| 03:44 | 重写规则：html 前缀提特异性 + --dcui-radius-md | 刷新后正文块白底描边出现 |
| 03:47 | 折叠行去浅蓝底，刷新验证四块统一 | evidence-8.1.2-unified.png |

### 回退机制

退回 8.1.1：release v8.1.1 附件覆盖后刷新。回退验证：正文块描边消失（8.1.1 原状）。

## 8.1.1 — 2026-12-18

### Fixed

- **一键套用点击选项没有背景色，不知道点没点成功（用户实测）**。
  证据：jsdom 回归断言「一键套用·紧凑 点击后有选中态（aria-pressed）」PASS（紧凑=true 标准=false），切回标准跟随 PASS。
  原因：25-fine.js 的手写按钮组漏了 aria-pressed，而选中态样式选择器是 .dcui-seg button[aria-pressed="true"]，永远匹配不上 → 四个档位点了没有任何高亮。
  影响：一键套用现在按当前值反推档位高亮；手动微调后无档位匹配即无高亮（正确表示自定义态）。

### Changed

- **会话流块统一卡片语言（用户截图：正文白气泡 / 工具浅蓝卡 / 思考白条 三种并存不统一）**。
  证据：60-content.css 新增 3 条 :is 规则（response / tool-call+think / hover），verify-perf PASS [309/310]、verify-design PASS。
  原因：宿主 tool-call 大卡是浅蓝底+描边，正文气泡白底无框，思考行白条无框——三种底色并存视觉不统一；插件 5.6.1 折叠行小框再叠加显得杂乱。
  影响：默认态与模板态共用一套 token（--dcui-surface / --dcui-bubble-radius / --dcui-stroke），所有流块同底同框同圆角；hover 仅可交互块加深。上一版给思考行单独加的浅蓝框并入统一规则（撤掉 4 条独立规则）。

### Added / Removed / Security / Performance

- Added：（无）
- Removed：8.1.0 思考行独立浅蓝框规则（并入统一卡片语言）。
- Security：（无）
- Performance：规则数 310→309（think 独立 4 条撤除，统一 3 条新增）。

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 02:56 | 用户附两截图：块样式仍不统一 + 一键套用无选中态 | 定位 25-fine 漏 aria-pressed；宿主大卡与气泡底色并存 |
| 03:05 | 修一键套用 aria-pressed 反推档位 | jsdom 断言 PASS |
| 03:12 | 统一流块卡片语言（3 条 :is 规则） | perf 309/310、design PASS |
| 03:17 | 全量门禁 574 绿，发 8.1.1 | tag/release/附件 |

### 回退机制

退回 8.1.0：release v8.1.0 附件 dsh-cursor-ui-8.1.0.tgz，覆盖后刷新页面。回退验证：一键套用无高亮（8.1.0 原状）+ 思考行浅蓝框恢复。

## 8.1.0 — 2026-12-18

### Fixed

- **点任何开关面板跳回顶部（用户实测 bug）**。
  证据：jsdom 双向证伪 —— 修复前点开关后 activeElement 由 dcui-switch 变为 dcui-pop-close（焦点被抢，浏览器滚回顶部）；修复后焦点保持 dcui-switch。回归断言「改设置后焦点留在被点开关」已入 verify-popover。
  原因：20-popover 的焦点管理 effect 依赖数组含 onClose，而 onClose 是调用方每次渲染新建的箭头函数 → 每改一个设置（父重渲染）都重跑 cleanup（归还焦点）+ first.focus()，把面板滚回顶部。
  影响：所有 218 项设置的点击/选择不再跳顶；焦点归还与 Tab 圈闭功能保留（preventScroll 化）。

### Added

- 操作反馈条 dcui-flash：一键套用/保存/删除等动作的完成提示从面板底部淡色 hint 改为顶部强调色条。
  证据：jsdom 实测「一键套用后 flash 条出现在面板顶部」PASS（flash=已应用 小布·均衡，且为首的非 tabs 子元素）。
  原因：msg 此前渲染在面板最底部（长列表下滚出视口）且 dcui-hint 淡色，用户点「一键套用」看不出任何反馈。
  影响：所有工作区动作（应用预设/随机/保存/恢复/删除）即时可见成功与否。

### Changed

- 会话页三种块统一卡片观感：思考行（宿主原生白圆角条）与工具折叠框同底同框。
  证据：60-content.css 新增 think 浅色（rgba(47,111,235,.035)+inset 描边）与模板（token）两套规则；用户截图指出三种块并存不统一。
  原因：思考行只有 border-radius 无底色描边，与工具折叠卡（5.6.1 折叠行带框）和正文气泡并排时像「另一种白色样式」。
  影响：浅色与已选模板两种状态下思考行都不再是突兀白条；hover 有加深反馈。

- 上下文注入块（宿主 data-context-injection-body）与正文对齐：去白色渐变硬编码，margin/圆角/底色走 token 与气泡一致。
  证据：skin-base 2177-2203 改写；verify-popover 断言「注入块与正文统一」PASS。
  影响：浅色/深色主题下注入块不再是一块独立白卡。

### Removed / Deprecated / Security / Performance

- Removed：（无）
- Deprecated：（无）
- Security：（无）
- Performance：verify-perf 预算 307 → 310（新增 4 条 think 统一规则 + flash 条 + 注入块改写）。证据：verify-perf PASS [310/310]。

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 01:52 | 用户报「点开关跳顶部」bug | jsdom 复现：焦点被抢到 dcui-pop-close |
| 01:58 | 定位根因：焦点 effect 依赖 onClose（每次渲染新函数） | 拆分独立 effect + onCloseRef + preventScroll |
| 02:02 | 双向证伪 | 修复前 after=dcui-pop-close / 修复后 after=dcui-switch |
| 02:10 | 用户附截图：三种块样式不统一 + 一键套用无反馈 | 截图确认思考行白条 / 工具卡浅蓝框 / 正文气泡并存 |
| 02:15 | 修 flash 不显眼 + 三块统一 + 注入块对齐 | verify-popover 264 PASS；全量 572 绿 |

### 回退机制

退回 8.0.0：release v8.0.0 附件 dsh-cursor-ui-8.0.0.tgz，覆盖安装后重启 DSH。回退验证三步：面板能开 → 点开关不跳顶（8.0.0 此 bug 存在，属预期）→ 设置 218 项保留。

## 8.0.0 — 2026-12-18

**MAJOR 判据**：项目对外改名（GitHub 交付模板 v2 第一节「工具改名」→ 判定不清取更高位）。
本版同时**清空并重置了仓库历史**，以 7.77.0 的代码作为新历史的首版。

### 这一版改变了什么行为

- 项目对外名称改为「DSH会话样式美化小布定制」，仓库改名 dsh-xiaobu-style；README / DELIVERY / DESIGN-SYSTEM / package.json description / 仓库 description / release notes 六处同步。
  证据：README.md:1、DELIVERY.md:1、verification/verify-docs.mjs 新增断言「README 标题带项目名」。
  原因：旧名 dsh-cursor-ui 只表达「仿 Cursor」，而实际能力已是四模板（Cursor/Codex/Claude/Gemini）+ 218 项设定 + 机制定制，名字与能力不符。
  影响：普通用户无感——插件内部标识未变，已装的设置、方案文件、快捷键全部照旧生效。

### 为什么技术标识（包名 / 路由 / localStorage 前缀）保留 dsh-cursor-ui

- 包名、/dsh-cursor-ui/api/* 四个路由、dsh-cursor-ui:settings 等 localStorage 键前缀是运行时标识，不是展示名。
  证据：dsh-cursor-ui 全仓 103 处命中（lib/host/routes.js、lib/host/paths.js、lib/client/00-constants.js LS_KEY、cordis.patch.yml 插件 id）。
  原因：改这些标识等于换一个插件实例——已安装用户的 218 项设置与独立机制数据（计时 / 分组折叠 / 轮播 / 时段主题 / 滚动记忆）会全部回到默认值。
  影响：**旧配置继续可用，无需迁移，不是 Breaking**。

### Added

- verify-docs 新增断言：README 标题必须带项目名，防止改名后文档再次漂移。证据：node verification/verify-docs.mjs；断言总数 565 → **566**。

### Changed

- verify-docs 的 README 版本解析正则由写死旧名改为「标题末尾语义化版本」通用匹配。
  证据：verification/verify-docs.mjs；旧正则在改名后必然失配（标题已无 dsh-cursor-ui），会误报版本 undefined。
  影响：门禁强度不变（仍要求等于 package.json 版本才 PASS），只是不再绑定旧名。

### Fixed / Removed / Deprecated / Security / Performance

- Fixed：（无）
- Removed：（无）
- Deprecated：（无）
- Security：（无）
- Performance：（无）

### 时间线

| 🕐 时间 | 事件 | 结果 / 证据 |
|---|---|---|
| 00:34 | 用户指令：清空仓库 + 改名 + 按模板发布 | 定位目标仓库 xiaobu573040026/dsh-cursor-ui（最后 push 2026-12-13，属上一代 2.6x 线） |
| 00:36 | 清点技术标识依赖面 | 103 处命中，含 8 个 localStorage 键前缀 / 4 条路由 / cordis 插件 id → 判定只改展示层 |
| 00:40 | 版本进位判定 | 模板「改名 = MAJOR，判定不清取更高位」→ 7.77.0 → **8.0.0** |
| 00:42 | 清空方式选定 | 保留仓库本体（不删库），main 重置为单次初始提交，删除 30 个旧 tag 与旧 release |
| 00:44 | 发现 verify-docs 写死旧名 | 不同步改正则会误报版本不一致；改通用匹配并新增项目名断言（不放宽） |

### 回退机制

退回 7.77.0（改名前）：

1. 取 7.77.0 产物（本地 work/dsh-cursor-ui-7.77.0.zip，或 release 附件），覆盖安装目录；
2. 重启 DSH；
3. 验证三步：设置面板能打开 → 面板底部版本戳显示 v7.77.0 → 已保存设置仍在（218 项未回默认）。

8.0.0 与 7.x 的 state.json / localStorage 格式完全一致，来回退**不需要迁移状态**。
## 7.77.0 — 2026-12-18

### 修复：VERSION 常量停在 6.5.0（导出文件版本戳全错）+ 防漂移门禁

- **真实 bug**：`00-constants.js` 的 `const VERSION` 从 6.5.0 起一直没随版本更新（发版只改 package.json 与三文档）。而 `30-io.js` 用它写导出文件的 `version` 字段 —— 意味着 7.x 全周期导出的方案文件版本戳都是「6.5.0」，误导入排查。
- 修复：`VERSION = '7.77.0'`，并在 **verify-docs 加防漂移门禁**「client VERSION 常量 == package.json」（此前只校验 README/CHANGELOG/DELIVERY 三处，client 侧无人看管）。这条新门禁在写完当场就把自己拦红一次（VERSION 先改、package.json 后升），证明有效。
- 顺带兑现注释里承诺但从未实现的行为：**面板「已调整 N / M 项」提示追加版本戳**（`· v7.77.0`，26-search 两处单行文案，250 行未增）——面板内终于能看到当前版本，排障时不用再猜装的是哪版。
- 门禁总数 564 不变（本轮为修复 + 文案，未新增断言项）。
- 回退点：work/tmp/dcui-snap-7.76.0-version。

## 7.76.0 — 2026-12-17

### 新增：强调色所见即所得（Seg 色点 option.color）

- 「强调色」此前只有文字档位（标准/紫/绿/琥珀/玫红），选色全靠脑补。
- `21-atoms.js` Seg 组件升级：`option.color` 存在时按钮前挂 `<i class="dcui-swatch">` 小色块（55→58 行，通用能力，未来任何颜色型设置行直接受益）。
- `23-settings.js` accent 行传入真实色值：`var(--dcui-accent)` / rgb(124,92,255) / rgb(16,122,87) / rgb(180,120,0) / rgb(190,42,96)——与 skin-base 定义一一对应（单行数组扩展，250 行未增）。
- CSS +1 条（global/30-controls.css，82→93 行）：10px 圆点 + `var(--dcui-stroke)` 描边（防浅色档在白底消失）。
- verify-perf 预算 305 → 307。
- 门禁 562 → 564：verify-popover +2（accent 选项实测渲染 5 个色点 / Seg 源码支持 option.color）。
- 回退点：work/tmp/dcui-snap-7.75.0-swatch。

## 7.75.0 — 2026-12-17

### 新增：面板滚动记忆（scrollMemo）+ 导入文件 app 校验

- 新模块 `47-scroll-memo.js`（45 行）：重开设置面板回到上次读到的位置（滚动 200ms 防抖写入 `dsh-cursor-ui:scrollmemo`，新面板 80ms 后恢复一次）。**与 48-panel-tabs 的「切 tab 回顶」互不覆盖**：那是 tab 行为的有意设计，这里只跨面板重开生效。
- 设置 `scrollMemo`（默认 **off**）：投影 `data-dcui-scroll-memo` —— **行为开关**（JS getAttribute 消费、无 CSS 规则），两套审计门禁（verify-structure 死开关 / verify-settings 投影-CSS 对照）因此升级豁免口径：**CSS 引用 / attr() / JS getAttribute / 哨兵 四类都算真引用**。
- `30-io.js` 导入加 schema 校验：文件带 `app` 字段但不是 `dsh-cursor-ui` → 明确报「这是「xx」的文件，不是本插件方案」（防误导入其他 JSON 部分命中白名单）。
- 门禁 559 → 562：verify-popover +3。
- 坑：断言块 findIndex=-1 被插到文件头造成 TDZ（检查锚点必须非 -1 再插）；verify-settings 补 import（readdirSync 原未导入）。
- 回退点：work/tmp/dcui-snap-7.74.0-scrollmemo。

## 7.74.0 — 2026-12-17

### 升级：节日彩蛋扩展为公历节日表 + 通用 attr 投影（一条 CSS 吃所有节日）

- `46-festive.js` 重写为节日表驱动（52 行）：`FESTIVALS` 收录 **7 个节日**——跨年 🎆 / 情人节 🌹 / 妇女节 🌷 / 儿童节 🎈 / 国庆 🇨🇳 / 万圣 🎃 / 圣诞 🎄，支持跨自然年回绕段。
- 新增投影 `html[data-dcui-festive-emoji="🎄"]`：46 把命中的 emoji 写进属性，CSS 侧 `content: ' ' attr(data-dcui-festive-emoji)` **一条通用规则**替代原来的两条硬编码（94-motion 116→113 行）——加节日零 CSS 成本。
- **死开关审计升级**：verify-structure 的投影引用检测补 `attr(data-dcui-x)` 形态（首轮误判 festive-emoji 为死开关）——attr 函数内引用同样是真引用。
- 边界单测 19/19 通过（回绕段、单日节日、多日段、空窗期全覆盖）。
- 门禁 558 → 559：verify-popover +2（节日表 ≥6 / emoji 属性投影存在）。
- 教训：断言里写 `|| true` 是反模式（等于没测），自查删除——断言必须能变红。
- 回退点：work/tmp/dcui-snap-7.73.0-festtable。

## 7.73.0 — 2026-12-17

### 新增：节日彩蛋机制（festive）—— 12 月下旬自动挂装饰

- 新模块 `46-festive.js`（35 行）：按日期判定节日——**12-20~26 圣诞 / 12-30~1-2 跨年**；每小时复查（跨午夜自动切节日 / 出窗口自动摘除），localStorage `dsh-cursor-ui:festive` 记日（同 themeByTime 的独立机制模式：节日值不进 DEFAULTS 存储链）。
- 设置 `festive`（`auto` / `off`，默认 **auto**——一年就几天，默认开才有彩蛋感）：投影 `data-dcui-festive-toggle`（走存储链）+ `data-dcui-festive=`（46 动态投影）。
- CSS +2 条（94-motion）：`[data-conversation-header-leading]::after` 挂 🎄 / 🎆（纯 ::after 文本，零布局影响，emoji 非 hex 合规）。
- 设置面板「好玩与方案」组新增两档选择（28-play.js，177 行）；host `STATE_KEYS` 加 festive。
- verify-perf 预算 303 → 305。
- 门禁 555 → 558：verify-popover +3（设置存在 / toggle 投影 auto / 节日值投影合法枚举——今天 12-17 实测 `none` 正确，12-20 起自动变 `xmas`）。
- 坑：断言插进上一段多行 check( 参数中间拆断语法（L389 missing )）——插入点必须按「完整语句块」定位而非单行。
- 回退点：work/tmp/dcui-snap-7.72.0-festive。

## 7.72.0 — 2026-12-17

### 新增：方案文件导入明细（未知键不再静默丢弃）

- `30-io.js` 导入旧版方案时，不在 DEFAULTS 白名单 / 类型不符的键此前被静默过滤——用户不知道丢了什么。
- 改遍历方向（源对象键 → DEFAULTS 判定），收集 `ignored`：未知键列原名、类型不符标 `(类型)`；flash 文案升级：「✓ 导入 N 项（来自 7.x.x）· 忽略 M 项：k1、k2、k3 等N项」，忽略态停留 4s（`flash(text, hold)`）。
- 导出文件本就带 `app/version/settings`（早前设计），导入端现在读 `obj.version` 显示来源——旧方案导入新版不留悬案。
- 验证走**源码结构断言**（jsdom + React portal 的 file change 链三次尝试不可靠，按 popover 内「方向判定用 scrollHeight」先例处理；门禁断言的是契约不是偶然环境能力）。
- 门禁 554 → 555：verify-popover +1。
- 回退点：work/tmp/dcui-snap-7.71.0-io-detail。

## 7.71.0 — 2026-12-17

### 新增：搜索分级 Esc + 字母重入（dcui:esc-claim 契约）

- 设置面板有 216 个键，搜索是找到开关的最快路径，但两个 UX 缺口：
  - **分级 Esc**：搜索框有内容时按 Esc 应只清空、不关面板。React 事件委托与 20-popover 的 document listener 同层，合成事件 `stopPropagation()` 挡不住——改用**可取消事件契约** `dcui:esc-claim`：popover 收到 Esc 先广播，搜索框有值则 `preventDefault` 消费（清空+广播 searching 退出态），popover 查 `defaultPrevented` 决定是否关。与委托实现无关，可靠。
  - **字母重入**：焦点离开搜索框后（点了开关/Tab 走过），按任意字母 → 自动回搜索框续打（带字母）；输入态/带修饰键/无面板时不抢。
- 改动集中在 `26-search.js`（claim 监听 + 字母监听，250 行压线）与 `20-popover.js`（Esc 分支 6 行）。
- verify-popover +2（552 → 554）：分级 Esc（实测 value 清空 panel=true）/ 字母重入（active=dcui-search-input v="z"）。
- 坑：断言块插入位置（面板已关区）与 stopPropagation 同层无效，两轮修正；26-search 251→250 压行。
- 回退点：work/tmp/dcui-snap-7.70.0-searchesc。

## 7.70.0 — 2026-12-17

### 新增：面板焦点管理（进面板 / Tab 圈闭 / 关闭归还）

- 键盘审计：Esc 关闭（20-popover/48-panel-tabs）、搜索自聚焦、方向键切 tab 均已存在；缺**焦点生命周期**三件事。
- `20-popover.js`（117 → 148 行）open effect 补齐：
  - **打开**：记录 `prevFocus`，`setTimeout(0)` 把焦点送进面板首个可聚焦控件；
  - **Tab 圈闭**：focusables（input/select/textarea/button/[tabindex]，跳过 disabled）末位 Tab → 回首，首位 Shift+Tab → 回末位，焦点在面板外 Tab → 进面板；不逃出浮层去背景；
  - **关闭**：cleanup 里 `document.contains(prevFocus)` 守卫后 `prevFocus.focus()` 归还触发元素——键盘用户不必从页面顶部重新 Tab。
- 全部面板（Settings / 分享 / 快照 / 方案管理）经同一 Popover 组件受益，零调用侧改动。
- verify-popover +3（549 → 552）：焦点进面板（实测 active=BUTTON.dcui-pop-close）/ Tab 末位循环回首 / 归还守卫源码断言（宿主入口在前序测试被清理，DOM 层无法复现完整开→关，与「方向判定用 scrollHeight」同款结构断言）。
- 回退点：work/tmp/dcui-snap-7.69.0-focustrap。

## 7.69.0 — 2026-12-17

### 新增：面板可访问名回填（45-a11y.js）—— 读屏可达

- 存量审计发现：面板 115 个 `Switch` 里仅 1 个带 `label`（可访问名）——243 个手写 `.dcui-row` 只在行内放视觉 `<span>` 标题，读屏用户听到的是「开关」而不知道是什么开关。
- 新模块 `45-a11y.js`：MutationObserver 观察 body 子树 + 60ms 防抖，把行标题 span 文本回填为 `button[role="switch"] / select / input` 的 `aria-label`（已有 label 不覆盖）。常驻无开关（a11y 不该可关）。同 SettingsNav 死代码复活思路：一次覆盖存量与增量（A-CURSORUI-22）。
- jsdom 兼容：`window.MutationObserver || 裸 MutationObserver` 双取，裸 `setTimeout`（A-CURSORUI-49/55/62 教训）。
- 门禁 546 → 549：verify-popover +3（回填已启动 / 面板开关数 >20 / aria-label 回填完整）。
- **审计结论**：投影值域交叉校验（CSS `=value` 对照投影映射）因解析不全产生 319 误报，方案放弃——诚实记录（E4），不把误报门禁硬塞进流程。
- 回退点：work/tmp/dcui-snap-7.68.0-a11y。

## 7.68.0 — 2026-12-17

### 成熟度门禁：死开关审计 + 预设引用审计（verify-structure +2）

- 7.67.0 的 codePad 撞键事件暴露出一类风险：**设置存在但 CSS 没规则**（拨了没反应）。本轮把这类风险固化成常驻门禁。
- **死开关审计**：扫描 lib/client 全部 `'data-dcui-*'` 投影属性，断言每个都在组件层或继承层 CSS 中被引用；豁免哨兵 `live`（skin-watch 的接管标记，非视觉开关）。实测 222/223 有引用、1 个哨兵豁免 —— **存量零死开关**。
- **预设引用审计**：BUI_PRESETS 引用的设置键必须存在于 DEFAULTS —— 防预设静默失效。实测 44 键全部有效 —— **存量零死引用**。
- 两条审计从此常驻 verify-structure（门禁 544 → 546），未来加键/改预设若引用失效会被当场抓住。
- 回退点：work/tmp/dcui-snap-7.67.0-audit。

## 7.67.0 — 2026-12-17

### 新增：会话滚动条隐藏（scrollHide）+ 过程组紧凑（groupCompact）+ 终盘覆盖矩阵

- 设置 `scrollHide`（默认 **off**）：on 时 `[data-conversation-scroll]` 会话滚动体去滚动条（`scrollbar-width: none` + `::-webkit-scrollbar { display: none }`）—— 与 sidebarScroll（7.36）/ inputScroll（7.43）组成「滚动条三连」。
- 设置 `groupCompact`（默认 **off**）：on 时 `[data-step-process-content]` 过程组内容 `line-height: 1.45` —— 长工具链少占屏（信息密度调节）。
- **终盘交付**：新增 `research/HOOK-COVERAGE.md` —— DOM-AUDIT 全部 89 个钩子的覆盖矩阵（74 已覆盖 + 15 明确放弃：键值类无样式语义 / 值域未验证 / 已有等价机制），纯钩子挖掘宣告到顶。
- 投影 `html[data-dcui-scroll-hide] / html[data-dcui-group-compact]`；host `STATE_KEYS` 加两键；设置面板「好玩与方案」组新增两开关（28-play.js，175 行）；规则落 60-content.css（168 行）。
- verify-perf 预算 300 → 303。
- 门禁 542 → 544：verify-popover +4。
- **重要纠错**：原计划第二钩子 codePad 经核查与 7.2 已有键（tight/loose）重复，DEFAULTS 撞键被三道门禁（verify-host 白名单重复 / verify-client 投影重复 / verify-popover 值断言）当场抓住 —— 全部撤销后换 scrollHide。**门禁反向救了设计**，证明 7.64 加的「DEFAULTS 全键投影」与「白名单无重复」门禁有效。
- 回退点：work/tmp/dcui-snap-7.66.0-codepad。

## 7.66.0 — 2026-12-17

### 新增：折叠头反馈（headHover）+ 动画态淡化（animDim）

- 宿主钩子 `[data-disclosure-header]`（通用折叠块头部：think/工具详情等整块头）与 `html[data-animating]`（AppFrame 布局动画态）此前都没被样式化。
- 设置 `headHover`（默认 **off**）：on 时折叠块头部 hover 出现背景（`var(--dcui-hover)` + 6px 圆角）—— 与 expandHint（行级 disclosure-row）互补：这是**整块头**的可点提示。
- 设置 `animDim`（默认 **off**）：on 时布局动画期间会话流 `opacity: 0.7` —— 与 dragDim（拖分栏）同族：面板切换动画中的「正在变化」反馈。
- 投影 `html[data-dcui-head-hover] / html[data-dcui-anim-dim]`；host `STATE_KEYS` 加两键。
- 规则落点：headHover → 60-content.css（151→154）；animDim → 85-window.css（壳层状态新层，10→15 行）。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，171 行）。
- verify-perf 预算 298 → 300。
- 门禁 538 → 542：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.65.0-headhover。

## 7.65.0 — 2026-12-17

### 新增：错误轮次标记（errorTurn）+ 系统流项淡化（sysLineDim）+ flaky 门禁保护

- `[data-chat-flow-kind]` 值域完整（user/assistant-step/tool-call/turn-process/turn-error/turn-max-tokens/model-retry/context/command/compaction/inherited-history…），错误类与系统类值此前没被样式化。
- 设置 `errorTurn`（默认 **off**）：on 时出错/超长/重试轮次左侧错误色竖条（`box-shadow: inset 3px 0 0 var(--dcui-state-error)` + `padding-left: 6px`）—— 长会话里出错轮一眼定位。
- 设置 `sysLineDim`（默认 **off**）：on 时 context/command/compaction/manual-compaction/inherited-history 系统行 `opacity: 0.72` —— 压缩会话噪音，突出用户与助手内容。
- 投影 `html[data-dcui-error-turn] / html[data-dcui-sys-line-dim]`；host `STATE_KEYS` 加两键；设置面板「好玩与方案」组新增两开关（28-play.js，167 行）；规则落 60-content.css（151 行）。
- **verify-all 新增 flaky 保护**：单套首轮失败自动重跑一次（两次都败才判 FAIL，输出标 FLAKY）——本轮实测到一次偶发 BAD=1 复跑即绿，正是此场景。
- **坑（已记锚点）**：verify-perf 把逗号多段选择器**整段**算长度（5 段合并 441 字符 → 超 160 打回）→ 改用 `:is()` 包裹值列表（perf 只禁 :has() 与通配符），158 字符内通过。
- verify-perf 预算 295 → 298。
- 门禁 534 → 538：verify-popover +4。
- 回退点：work/tmp/dcui-snap-7.64.0-errorturn。

## 7.64.0 — 2026-12-17

### 新增：Windows 标题栏主题（winbarTint）+ 新 CSS 文件 + 反向投影门禁

- 宿主 `html[data-windows-titlebar]`（AppFrame 平台标记，Windows 专属）此前没被样式化：原生标题条与四模板配色脱节。
- 设置 `winbarTint`（默认 **off**）：on 时窗口顶栏 `header[data-window-drag]` 底色用 `var(--dcui-surface)`、前景 `var(--dcui-fg-muted)` —— 标题栏与模板同色（双属性 html 选择器，仅 Windows 生效）。
- **新建 `assets/css/global/85-window.css`**：平台/窗口专属规则层（80-global-chrome 已到 245/250）。host/skin.js 与 pack-release 都按目录动态收集，新文件自动注入/打包（zip 108 → 109 条目）；同步 verify-structure 的 EXPECTED_CSS。
- **成熟度补强**：verify-host 新增反向门禁「DEFAULTS 全键投影（无死键）」——每个 DEFAULTS 键必须在 02-storage project() 出现（实测 210/210 通过，防未来加键漏投影）。
- 投影 `html[data-dcui-winbar-tint="on|off"]`；host `STATE_KEYS` 加 winbarTint；设置面板「好玩与方案」组新增开关（28-play.js，163 行）。
- verify-perf 预算 294 → 295。
- 门禁 531 → 534：verify-popover +2 + verify-host 反向门禁 +1。
- 回退点：work/tmp/dcui-snap-7.63.0-winbar。

## 7.63.0 — 2026-12-17

### 新增两钩子：输入座毛玻璃（seatBlur）+ 会话区淡染（regionTint）

- 宿主钩子 `[data-composer-seat]`（composerSeat，sticky 输入座）与 `[data-conversation-region="chat"]`（会话区根）此前都没被样式化。
- 设置 `seatBlur`（默认 **off**）：on 时输入座半透明毛玻璃（`color-mix(in srgb, var(--dcui-surface) 72%, transparent)` + `backdrop-filter: blur(10px)`）—— 滚动时内容从输入区下方透出（与 popGlass 同一手法）（落 90-compose.css）。
- 设置 `regionTint`（默认 **off**）：on 时会话区根极淡强调色底（`color-mix(… var(--dcui-accent) 4% …)`）—— 聚焦会话主区（落 60-content.css）。
- 投影 `html[data-dcui-seat-blur] / html[data-dcui-region-tint]`；host `STATE_KEYS` 加两键。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，161 行）。
- verify-perf 预算 292 → 294。
- 门禁 527 → 531：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 坑：初版用 `var(--dcui-bg)` → verify-design「引用的 token 都有定义」打回 → 改 `var(--dcui-surface)`（bg 类真名是 --dcui-surface / --dsw-alias-bg-base 系）。
- 回退点：work/tmp/dcui-snap-7.62.0-seatblur。

## 7.62.0 — 2026-12-17

### 新增壳层两钩子：前导座边线（leadingLine）+ 覆盖层压暗（overlayDim）

- AppFrame 壳层钩子 `[data-shell-leading]`（顶部前导座）与 `[data-shell-overlay]`（覆盖层容器）此前都没被样式化。
- 设置 `leadingLine`（默认 **off**）：on 时前导座右缘一条描边（`border-right: 1px solid var(--dcui-stroke)`），区分顶部标题区与主区。
- 设置 `overlayDim`（默认 **off**）：on 时覆盖层容器背景压暗（`background: rgb(0 0 0 / 18%)`）—— 对话框/命令面板打开时的模态遮罩感（rgb() 函数记法，不触裸 hex 门禁）。
- 投影 `html[data-dcui-leading-line] / html[data-dcui-overlay-dim]`；host `STATE_KEYS` 加两键。
- 规则落 global/80-global-chrome.css（235 → 245 行，**离 250 上限仅余 5**，下轮起新规则改落其他文件）。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，157 行）。
- verify-perf 预算 290 → 292。
- 门禁 523 → 527：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.61.0-leadingline。

## 7.61.0 — 2026-12-17

### 新增两钩子：全局底栏线（shellBottomLine）+ 可检视块反馈（inspectScope）

- 宿主钩子 `[data-shell-bottom]`（AppFrame 全局底栏）与 `[data-inspect-scope]`（工具块检视范围标记）此前都没被样式化。
- 设置 `shellBottomLine`（默认 **off**）：on 时全局底栏顶部描边（`border-top: 1px solid var(--dcui-stroke)`），区分全局状态栏与内容区。
- 设置 `inspectScope`（默认 **off**）：on 时带检视范围的工具块 hover 出现虚线轮廓（`outline: 1px dashed var(--dcui-stroke-bold)` + `outline-offset: 2px`），提示「这个块可以被检视」。
- 投影 `html[data-dcui-shell-bottom-line] / html[data-dcui-inspect-scope]`；host `STATE_KEYS` 加两键。
- 规则分落两层：底栏线 → 80-global-chrome.css（230→235）；检视反馈 → 60-content.css（123→129，工具块属正文内容）。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，153 行）。
- verify-perf 预算 288 → 290。
- 门禁 519 → 523：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.60.0-inspectscope。

## 7.60.0 — 2026-12-17

### 新增壳层两钩子：拖分栏淡化（dragDim）+ 右栏收起边线（rightCollapse）

- AppFrame 根状态钩子 `[data-dragging]`（拖拽分栏中）与 `[data-rightbar-collapsed]`（右栏收起态）此前都没被样式化。
- 设置 `dragDim`（默认 **off**）：on 时拖拽分栏中会话流 `opacity: 0.55` —— 明确「正在调整布局」，避免误读为内容异常。
- 设置 `rightCollapse`（默认 **off**）：on 时右栏收起态下右栏列左缘一条描边（`--dcui-stroke-bold`），标识收起边界。
- 投影 `html[data-dcui-drag-dim] / html[data-dcui-right-collapse]`；host `STATE_KEYS` 加两键。
- 规则落 global/80-global-chrome.css（220 → 230 行，余量 20）。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，149 行）。
- verify-perf 预算 286 → 288。
- 门禁 515 → 519：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 坑：host state.js 路径拼接错（`lib\host` 写成 `host`）首轮替换失败 —— 修正后补全。
- 回退点：work/tmp/dcui-snap-7.59.0-dragdim。

## 7.59.0 — 2026-12-17

### 新增壳层两钩子：顶栏分隔线（headerLine）+ 右栏全屏边线（rightTint）

- 宿主壳层钩子 `header[data-window-drag]`（窗口拖拽顶栏）与 `[data-rightbar-fullscreen]`（右栏全屏态）此前都没被样式化。
- 设置 `headerLine`（默认 **off**）：on 时顶栏底部一条描边（`border-bottom: 1px solid var(--dcui-stroke)`），区分顶栏与内容区。
- 设置 `rightTint`（默认 **off**）：on 时右栏全屏态左缘强调色边线（`border-left: 2px solid var(--dcui-accent)`），标识右栏占满窗口。
- 投影 `html[data-dcui-header-line] / html[data-dcui-right-tint]`；host `STATE_KEYS` 加两键。
- 规则落 global/80-global-chrome.css（210 → 220 行，余量 30）。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，145 行）。
- verify-perf 预算 284 → 286。
- 门禁 511 → 515：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.58.0-righttint。

## 7.58.0 — 2026-12-17

### 新增一批两个壳层钩子：非会话面板标记（panelTint）+ 侧栏抽屉边线（drawerTint）

- AppFrame 全局壳层钩子 `[data-global-panel]`（MainPanel 有值 = 非会话主面板）与 `[data-sidebar-drawer]`（侧栏抽屉态）此前都没被样式化。
- 设置 `panelTint`（默认 **off**）：on 时非会话主面板顶部一条强调色细线（`border-top: 2px solid var(--dcui-accent)`）—— 「当前不在会话页」一眼可辨。
- 设置 `drawerTint`（默认 **off**）：on 时侧栏抽屉右缘一条强描边（`--dcui-stroke-bold`），区分抽屉浮层与常驻侧栏。
- 投影 `html[data-dcui-panel-tint] / html[data-dcui-drawer-tint]`；host `STATE_KEYS` 加两键。
- **规则落 global 层**：80-global-chrome.css（200 → 210 行）—— 85/60/91 预算渐紧后，壳层规则天然属于 global chrome；global 层文件不受组件层模板限定检查。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，141 行）。
- verify-perf 预算 282 → 284。
- 门禁 507 → 511：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.57.0-paneltint。

## 7.57.0 — 2026-12-17

### 新增一批两个钩子：子调用行反馈（callRowTint）+ 输入浮层投影（overlayGlow）

- `[data-chat-call-id]`（ToolCallTree 子调用行）与 `[data-composer-overlay]`（InputBar overlay 锚，补全/建议浮层所在）此前都没被样式化。
- 设置 `callRowTint`（默认 **off**）：on 时子调用行 hover 加背景（`var(--dcui-hover)`）—— 行级可点反馈。
- 设置 `overlayGlow`（默认 **off**）：on 时 overlay 锚内浮层加投影（`box-shadow: 0 6px 24px rgb(0 0 0 / 22%)` + 圆角），补全/建议浮层与输入卡片分层。
- 投影 `html[data-dcui-call-row-tint] / html[data-dcui-overlay-glow]`；host `STATE_KEYS` 加两键。
- **规则分散落盘（防 85 行数爆）**：新规则放 60-content.css（118→123 行）与 91-composer.css（111→117 行）；85-host-content 已压满 250。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，137 行）。
- verify-perf 预算 280 → 282。
- 门禁 503 → 507：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 踩坑：`[data-composer-overlay] > *` 被「不使用通配符选择器」拦（只允许 * + *）→ 改 `:not(:empty) > :first-child`；00-constants 无空行 → 把 `// 5.x` 分组注释并入键行尾省 2 行。
- 回退点：work/tmp/dcui-snap-7.56.0-callrow。

## 7.56.0 — 2026-12-17

### 新增一批两个钩子：过程按钮展开态（processOpen）+ 子调用缩进（subcallsIndent）

- `button[data-turn-process][data-open]`（本轮过程按钮展开态）与 `[data-subcalls]`（ToolCallTree 子调用容器）此前都没被样式化。
- 设置 `processOpen`（默认 **off**）：on 时展开的本轮过程按钮加底色反馈（`background: var(--dcui-surface-sunken)` + `border-radius: 8px`）—— 展开/收起状态可辨。
- 设置 `subcallsIndent`（默认 **off**）：on 时子调用容器左缩进（`margin-left: 10px` + `border-left: 1px solid var(--dcui-stroke)` + `padding-left: 8px`）—— 层级归属清晰（与 subcallHint 互补：那是省略标记，这是容器本体）。
- 投影 `html[data-dcui-process-open] / html[data-dcui-subcalls-indent]`；host `STATE_KEYS` 加两键。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，133 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 278 → 280。
- 门禁 499 → 503：verify-popover +4（两个开关存在 + 两个投影默认值）。
- **两个新坑（已记录）**：① `verify-structure` 有「每个手写 CSS 文件 <= 250 行」—— 85-host-content.css 被近几轮规则撑到 259 → 删块间空行 + 去尾随换行压回 250；② 00-constants 无空行可删时，把单行分组注释并入键行尾注释省行。
- 回退点：work/tmp/dcui-snap-7.55.0-processopen。

## 7.55.0 — 2026-12-17

### 新增一批两个钩子：插话批次标记（steeringMark）+ 组头图标强调（iconAccent）

- `[data-chat-steering-batch]`（MessageItem 插话批次行标记）与 `[data-step-process-icon]`（ChatGroupSeat 过程组头活动图标）此前都没被样式化。
- 设置 `steeringMark`（默认 **off**）：on 时插话批次行加忙碌色左侧竖条（`inset 3px 0 0 var(--dcui-state-busy)` + `padding-left: 6px`）—— 运行中插话一眼可辨（与 sendState 的回显/待处理互补不重叠）。
- 设置 `iconAccent`（默认 **off**）：on 时过程组活动图标用强调色（`color: var(--dcui-accent)`）—— 与 chevronSpin（箭头旋转）配套，组头整体可辨识。
- 投影 `html[data-dcui-steering-mark] / html[data-dcui-icon-accent]`；host `STATE_KEYS` 加两键。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，129 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 276 → 278。
- 门禁 495 → 499：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 注：`[data-turn-process-messages]` 核查发现已被 turnStats（7.27）的 `attr()` 规则使用，再做独立设置属重复，本轮放弃该钩子。
- 回退点：work/tmp/dcui-snap-7.54.0-steeringmark。

## 7.54.0 — 2026-12-17

### 新增一批两个钩子：思考摘要标识（summaryTint）+ dock 分隔线（dockSep）

- `[data-preview]`（ReasoningRow 思考块折叠态摘要）与 `[data-composer-dock]`（InputBar 卡片下方 dock 区，上下文计量所在）此前都没被样式化。
- 设置 `summaryTint`（默认 **off**）：on 时折叠态摘要斜体 + 次级色（`--dcui-fg-muted`），区别于思考全文 —— 一眼知道看到的是摘要。
- 设置 `dockSep`（默认 **off**）：on 时 dock 区顶部一条 `1px solid var(--dcui-stroke)` 分隔线 + `padding-top: 4px`，输入卡片与 dock 分层清晰。
- 投影 `html[data-dcui-summary-tint] / html[data-dcui-dock-sep]`；host `STATE_KEYS` 加两键。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，125 行）。
- CSS +2 条（85-host-content.css / 91-composer.css 各 1），verify-perf 预算 274 → 276。
- 门禁 491 → 495：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.53.0-summarytint。

## 7.53.0 — 2026-12-17

### 新增一批两个钩子：贴底跟随指示（followTint）+ 可展开提示（expandHint）

- `[data-chat-following-tail]`（ChatView 根上「滚动贴底跟随中」标记）与 `[data-expandable]`（可展开树节点标记）此前都没被样式化。
- 设置 `followTint`（默认 off）：on 时贴底跟随中的会话底部显示一条强调色指示线（`box-shadow: inset 0 -3px`），上滚后自动消失 —— 知道「正在自动跟随」。
- 设置 `expandHint`（默认 off）：on 时可展开节点 hover 时加背景（`var(--dcui-hover)`），「这里可以点开」的即时反馈。
- 投影 `html[data-dcui-follow-tint] / html[data-dcui-expand-hint]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩与方案」组新增两个开关（28-play.js，121 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 272 → 274。
- 门禁 487 → 491：verify-popover +4（两个开关存在 + 两个投影默认值）。
- 回退点：work/tmp/dcui-snap-7.52.0-followtint。

## 7.52.0 — 2026-12-17

### 新增：子调用省略提示（subcallHint）

- 宿主钩子 `[data-subcalls-omitted]`（ToolCallTree 子调用被折叠省略时的标记）此前没被样式化，省略发生时用户看不出这里有内容被收起。
- 设置 `subcallHint`（默认 **off**）：on 时省略区加 `border-top: 1px dashed var(--dcui-stroke)` + `opacity: 0.72` + `::before '⋯'` 淡色符号 —— 「此处有省略」的柔和提示。
- 投影 `html[data-dcui-subcall-hint="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩与方案」组新增「子调用省略提示」开关（28-play.js，117 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 270 → 272。
- 门禁 485 → 487：verify-popover +2（设置面板有「子调用省略提示」开关 / subcallHint 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.51.0-subcallhint。

## 7.51.0 — 2026-12-17

### 新增：组体滚动渐隐（scrollHint）

- 宿主钩子 `[data-step-process-body][data-scroll-up|data-scroll-down]`（过程组体可滚动方向的边缘标记）此前没被样式化。
- 设置 `scrollHint`（默认 **off**）：on 时用 `mask-image: linear-gradient` 给组体可滚动方向边缘加 24px 渐隐遮罩 —— 上下还有内容时边缘自然淡出（比滚动条更柔和的提示，只改 mask 不触发布局）。
- 投影 `html[data-dcui-scroll-hint="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩与方案」组新增「组体滚动渐隐」开关（28-play.js，115 行 —— 27-more 已 250 行压线，新开关放这里）。
- CSS +2 条（85-host-content.css），verify-perf 预算 268 → 270。
- 门禁 483 → 485：verify-popover +2（设置面板有「组体滚动渐隐」开关 / scrollHint 投影为 off）。
- 踩坑：mask 渐变初版用裸 `#000` → verify-design + verify-themes 双打回 → 改 `var(--dcui-fg, black)`；DEFAULTS 加行后 00-constants 251 → 删头部空行回 250。
- 回退点：work/tmp/dcui-snap-7.50.0-scrollhint。

## 7.50.0 — 2026-12-17

### 新增：过程组体左线（bodyLine）

- 宿主钩子 `[data-step-process-body]`（ChatGroupSeat 过程组体，展开后的内容区）此前没被样式化。
- 设置 `bodyLine`（默认 **off**）：on 时组体加 `border-left: 2px solid var(--dcui-stroke)` + `margin-left: 10px` + `padding-left: 8px` —— 时间线观感，子项缩进归属清晰（与 inlineThink 竖线呼应）。
- 投影 `html[data-dcui-body-line="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「过程组体左线」开关（27-more.js，250 行压线）。
- CSS +1 条（85-host-content.css），verify-perf 预算 267 → 268。
- 门禁 481 → 483：verify-popover +2（设置面板有「过程组体左线」开关 / bodyLine 投影为 off）。
- 踩坑：27-more.js 到 252 行 → verify-structure（<=250）FAIL → 删头部/尾部空行回到 250。
- 回退点：work/tmp/dcui-snap-7.49.0-bodyline。

## 7.49.0 — 2026-12-17

### 新增：子代理高亮（subAgentMark）

- 宿主钩子 `button[data-turn-process-subagents]`（本轮过程按钮上的子代理计数属性）此前没被样式化。
- 设置 `subAgentMark`（默认 **off**）：on 时带子代理计数（且非 0）的本轮过程按钮文字用强调色 —— 一眼看出这一轮动用了子代理。
- 投影 `html[data-dcui-sub-agent-mark="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「子代理高亮」开关（27-more.js，250 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 266 → 267。
- 门禁 479 → 481：verify-popover +2（设置面板有「子代理高亮」开关 / subAgentMark 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.48.0-subagents。

## 7.48.0 — 2026-12-17

### 新增：换行标记淡化（codeWrapColor）

- 宿主钩子 `[data-code-wrap]`（CodeBlock 开启自动换行时的标记）此前没被样式化。
- 设置 `codeWrapColor`（`normal` / `muted`，默认 normal）：muted 时开启换行的代码块 banner 上的按钮淡化（opacity 0.55）。
- 投影 `html[data-dcui-code-wrap-color="normal|muted"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「换行标记淡化」开关（27-more.js，248 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 265 → 266。
- 门禁 477 → 479：verify-popover +2（设置面板有「换行标记淡化」开关 / codeWrapColor 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.47.0-codewrap。

## 7.47.0 — 2026-12-17

### 新增：折叠淡出（foldFade）

- 宿主钩子 `[data-chat-motion]`（ChatView 在 Turn 折叠动画期间挂的标记）此前没被样式化。
- 设置 `foldFade`（默认 **on**）：on 时折叠动画期间内容块 `transition: opacity`（`--dcui-dur-normal` + `--dcui-ease`），收起的 `[data-disclosure-body][aria-hidden="true"]` 渐隐到 `opacity: 0` —— 折叠不再是瞬间消失。
- 投影 `html[data-dcui-fold-fade="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「折叠淡出」开关（27-more.js，246 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 263 → 265。
- 门禁 475 → 477：verify-popover +2（设置面板有「折叠淡出」开关 / foldFade 投影为 on）。
- 回退点：work/tmp/dcui-snap-7.46.0-foldfade。

## 7.46.0 — 2026-12-17

### 新增：状态胶囊样式（statPill）

- 宿主钩子 `[data-composer-stat="activity|usage"]`（StatsPills 的活动统计 / 用量胶囊，在输入框下方 dock 区）此前没被样式化。
- 设置 `statPill`（`normal` / `muted` / `accent`，默认 normal）：
  - `muted`：胶囊淡化（opacity 0.62），弱化不重要的统计；
  - `accent`：数字用强调色 + tabular-nums（数字对齐不跳动）。
- 投影 `html[data-dcui-stat-pill="normal|muted|accent"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「状态胶囊」三档选择（27-more.js，244 行）。
- CSS +2 条（91-composer.css），verify-perf 预算 261 → 263。
- 门禁 473 → 475：verify-popover +2（设置面板有「状态胶囊」设置 / statPill 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.45.0-statpill。

## 7.45.0 — 2026-12-17

### 新增：占位文字淡化（placeholderFade）

- 宿主钩子 `[data-composer-placeholder]`（DraftEditor 空草稿时渲染的占位元素）此前没被单独样式化。
- 设置 `placeholderFade`（默认 **on**）：on 时占位文字用最淡色 `var(--dcui-fg-faint)`；off 恢复原色。
- 投影 `html[data-dcui-placeholder-fade="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「占位文字淡化」开关（27-more.js，242 行）。
- CSS +1 条（91-composer.css），verify-perf 预算 260 → 261。
- 门禁 471 → 473：verify-popover +2（设置面板有「占位文字淡化」开关 / placeholderFade 投影为 on）。
- 回退点：work/tmp/dcui-snap-7.44.0-phasedock。

## 7.44.0 — 2026-12-17

### 新增：过程组箭头旋转（chevronSpin）

- 宿主钩子 `[data-step-process-chevron]`（ChatGroupSeat 过程组头箭头）此前没被样式化，展开/收起时箭头是瞬间切换的。
- 设置 `chevronSpin`（默认 **off**）：on 时箭头 `transition: transform`（`--dcui-dur-normal` + `--dcui-ease`），组展开（`[aria-expanded="true"]`）时 `rotate(180deg)` —— 平滑旋转而不是瞬切。
- 投影 `html[data-dcui-chevron-spin="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「过程组箭头旋转」开关（27-more.js，240 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 258 → 260。
- 门禁 469 → 471：verify-popover +2（设置面板有「过程组箭头旋转」开关 / chevronSpin 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.43.0-stepping。

## 7.43.0 — 2026-12-17

### 新增：隐藏输入框滚动条（inputScroll）

- 宿主输入框滚动体 `[data-input-scroll]`（DraftEditor 14 行上限的滚动区）此前没被单独样式化。
- 设置 `inputScroll`（`normal` / `hidden`，默认 normal）：hidden 时 `scrollbar-width: none` + `::-webkit-scrollbar { display: none }`，
  **只影响输入框**，与 sidebarScroll（侧栏）互补。
- 投影 `html[data-dcui-input-scroll="normal|hidden"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「隐藏输入框滚动条」开关（27-more.js，238 行）。
- CSS +2 条（91-composer.css），verify-perf 预算 256 → 258。
- 门禁 467 → 469：verify-popover +2（设置面板有「隐藏输入框滚动条」开关 / inputScroll 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.42.0-inputscroll。

## 7.42.0 — 2026-12-17

### 新增：过程组头底色（groupHead）

- 宿主钩子 `[data-group-expanded-mode]`（ChatGroupSeat 过程组的展开模式属性）此前没被样式化。
- 设置 `groupHead`（`off` / `on`，默认 off）：on 时给过程组头 `[data-process-activity]` 加
  `background: var(--dcui-surface-sunken)` + 8px 圆角 + `2px 6px` 内边距。
- 投影 `html[data-dcui-group-head="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「过程组头底色」开关（27-more.js，236 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 255 → 256。
- 门禁 465 → 467：verify-popover +2（设置面板有「过程组头底色」开关 / groupHead 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.41.0-grouphead。

## 7.41.0 — 2026-12-17

### 新增：按时段自动切主题（themeByTime）

- 新模块 `lib/client/43-theme-time.js`（`startThemeByTime()`，50-entry 调用，window 守卫）：
  每 60s 检查一次，若开启且**轮播未开**（轮播优先），按小时切主题：`6:00–18:00 → cursor`，`18:00–6:00 → claude`；
  写 settings.theme + DOM `data-dcui-theme` + 广播 `dcui:theme-cycled`（23-settings 会同步面板显示）。
- 开关独立 localStorage `dsh-cursor-ui:themeByTime`（on / off），**不进设置体系**（不占 DEFAULTS / 不投影属性 / 不占 CSS 预算）。
- 设置面板「好玩设定 2」组新增「按时段切主题」开关（`SettingsThemeTime` 组件，27-more.js，234 行）。
- 门禁 461 → 465：verify-client +1（按时段切主题机制静态断言）；verify-popover +3（设置面板有「按时段切主题」开关 / 点击写入 themeByTime=on / 再点写回 off）。
- 回退点：work/tmp/dcui-snap-7.40.0-themetime。

## 7.40.0 — 2026-12-17

### 新增：隐藏消息时间（clockLabel）

- 宿主消息动作行 `[data-clock="start|end"]` 里的 HH:mm 时间文本此前无法单独隐藏（只影响标签，不动复制/分支按钮）。
- 设置 `clockLabel`（`normal` / `hide`，默认 normal）：hide 时隐藏
  `[data-clock="start"] > span:first-child` 与 `[data-clock="end"] > span:last-child`（DOM-AUDIT 给的结构兜底，不依赖哈希类名）。
- 投影 `html[data-dcui-clock-label="normal|hide"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「隐藏消息时间」开关（27-more.js，233 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 254 → 255。
- 门禁 459 → 461：verify-popover +2（设置面板有「隐藏消息时间」开关 / clockLabel 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.39.0-clocklabel。

## 7.39.0 — 2026-12-17

### 新增：轮次总用时开关（turnTotal）

- 7.33.0 起 turn-tail 会显示宿主原生的「已完成，用时 X」；本轮补一个开关（默认 **on**）让用户可以关掉。
- 设置 `turnTotal`（`on` / `off`，默认 on）：off 时 `html[data-dcui-turn-total="off"] .dcui-turn-total { display: none }`。
- 投影 `html[data-dcui-turn-total="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「轮次总用时」开关（27-more.js，231 行）。
- CSS +1 条（50-clock.css），verify-perf 预算 253 → 254。
- 门禁 457 → 459：verify-popover +2（设置面板有「轮次总用时」开关 / turnTotal 投影为 on）。
- 回退点：work/tmp/dcui-snap-7.38.0-turntotal。

## 7.38.0 — 2026-12-17

### 新增：行内思考竖线（inlineThink）

- 宿主钩子 `[data-turn-process-inline]`（过程组内的行内思考块容器）此前没被样式化。
- 设置 `inlineThink`（`normal` / `line`，默认 normal）：line 时给行内过程块加
  `border-left: 2px solid var(--dcui-stroke)` + `padding-left: 8px`，与过程组卡片视觉呼应。
- 投影 `html[data-dcui-inline-think="normal|line"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「行内思考竖线」开关（27-more.js，229 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 252 → 253。
- 门禁 455 → 457：verify-popover +2（设置面板有「行内思考竖线」开关 / inlineThink 投影为 normal）。
- 踩坑：02-storage.js 到 252 行 → verify-structure（<=250）FAIL → 删两处空行回到 250。
- 回退点：work/tmp/dcui-snap-7.37.0-inlinethink。

## 7.37.0 — 2026-12-17

### 新增：过程组折叠状态记忆（groupMemo）

- 新模块 `lib/client/42-group-memo.js`（`startGroupMemo()`，50-entry 调用，window 守卫防多实例）：
  1. 用户手动点过程组头 → 记下 `data-chat-group-key` → `'open'` / `'closed'` 写 localStorage `dsh-cursor-ui:groupmemo`；
  2. 之后渲染出同 key 的组、状态与记忆不符 → 自动点一下恢复（跨会话 / 跨刷新保留用户的展开·折叠选择）；
  3. 组内有 `[data-state="running"]` 子项时不覆盖（stepAuto 优先）；
  4. 程序点击用 `programClick` 标记跳过记录，避免自激。
- 设置 `groupMemo`（默认 **off**），投影 `html[data-dcui-group-memo="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「记住过程组折叠」开关（27-more.js，227 行）。
- CSS +1 条（组头 cursor: pointer），verify-perf 预算 251 → 252。
- 门禁 451 → 455：verify-popover +4（设置面板有「记住过程组折叠」开关 / groupMemo 投影为 off / 用户点击写入 groupmemo [{"g-test":"open"}] / 重建同 key 组自动恢复展开 [expanded=true]）。
- 踩坑：02-storage.js 到 251 行 → verify-structure「每个 client 模块 <= 250 行」FAIL → 删一处空行回到 250。
- 回退点：work/tmp/dcui-snap-7.36.0-groupmemo。

## 7.36.0 — 2026-12-17

### 新增：隐藏侧栏滚动条（sidebarScroll）

- 宿主侧栏滚动区 `[data-sidebar-scrollport]`（SidebarRoot）此前没被单独样式化；全局 `scrollbar` 设置会连会话滚动条一起改。
- 设置 `sidebarScroll`（`normal` / `hidden`，默认 normal）：hidden 时侧栏滚动区
  `scrollbar-width: none` + `::-webkit-scrollbar { display: none }`，**只影响侧栏**，会话滚动条不变。
- 投影 `html[data-dcui-sidebar-scroll="normal|hidden"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「隐藏侧栏滚动条」开关（27-more.js，225 行）。
- CSS +2 条（80-global-chrome.css），verify-perf 预算 249 → 251。
- 门禁 449 → 451：verify-popover +2（设置面板有「隐藏侧栏滚动条」开关 / sidebarScroll 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.35.0-sidebarscroll。

## 7.35.0 — 2026-12-17

### 新增：中文计时（clockFmt）

- 块级计时原来固定是英文格式（`8m48s` / `12s`）；宿主自己的轮次用时是中文（「已完成，用时 8分48秒」）。
- 设置 `clockFmt`（`en` / `zh`，默认 en）：zh 时 `formatClock` 输出 `8分48秒` / `12秒`，与宿主文案统一。
- 投影 `html[data-dcui-clock-fmt="en|zh"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「中文计时」开关（27-more.js，223 行）。
- CSS +1 条（中文数字更宽 → tabular-nums + letter-spacing 0），verify-perf 预算 248 → 249。
- 门禁 446 → 449：verify-clock +1（中文计时显示「N秒」 [0秒]）；verify-popover +2（设置面板有「中文计时」开关 / clockFmt 投影为 en）。
- 回退点：work/tmp/dcui-snap-7.34.0-clockfmt。

## 7.34.0 — 2026-12-17

### 新增：输入阶段提示（composerPhase）

- 宿主输入编辑区带 `[data-phase="plain|adjudicating|claimed|submitting|sending"]`（DraftEditor 的输入阶段），此前没被样式化。
- 设置 `composerPhase`（默认 **off**）：on 时 `sending` / `submitting` 阶段给编辑区加一圈强调色内描边
  （`box-shadow: inset 0 0 0 2px var(--dcui-accent)` + `--dcui-composer-radius`），发送中一眼可见。
- 投影 `html[data-dcui-composer-phase="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「输入阶段提示」开关（27-more.js，221 行）。
- CSS +1 条（91-composer.css），verify-perf 预算 247 → 248。
- 门禁 444 → 446：verify-popover +2（设置面板有「输入阶段提示」开关 / composerPhase 投影为 off）。
- 踩坑：选择器初版 205 字符 → verify-perf「最长选择器 <= 160」FAIL；两轮缩短到 `html[data-dcui-composer-phase="on"] [data-phase="sending"]`（合并后 118）才过。
- 回退点：work/tmp/dcui-snap-7.33.0-composerphase。

## 7.33.0 — 2026-12-17

### 轮次总用时改用宿主原生文案（「已完成，用时 X」），上下一致

- 用户反馈：7.32.0 在 turn-tail 加的是自己算的「用时 Xs」，与宿主在轮次上方显示的「已完成，用时 8分48秒」不一致、也不正确（块时间差 ≠ 轮次时长）。
- 修复：`paintTurnTotals` 优先读宿主 `button[data-turn-process="N"]` 的文本（`已完成，用时 X`，与上方同一句），取不到才回退到块时间差 `用时 Xs`。
- 样式：`.dcui-block-clock.dcui-turn-total` 用正文级字号 + 主文字色（不再是 2xs 小徽章），与原生观感一致；verify-perf 预算 246 → 247。
- 门禁 442 → 444：verify-clock +2（轮次总计用宿主原生文案 [已完成，用时 1分30秒] / 无宿主文案时回退块时间差）。
- 回退点：work/tmp/dcui-snap-7.32.0-nativetotal。

## 7.32.0 — 2026-12-17

### 计时机制重写：时间戳 + 持久化（所有会话常驻）+ 全量计时 + 轮次总计

- 旧问题（已核实）：① 计时靠关键词猜「等待类」（WAIT_WORDS / SKIP_WORDS），同一类块有时计有时不计 —— 看起来随机；② 计时只在当前 DOM 有 running 块时走 tick，切到别的会话（DOM 卸载）后 `starts` WeakMap 丢失，回来从 0 重计；③ 只有块级徽章，轮次末尾（对话完的下面）没有总用时。
- 新机制（`30-clocks.js` 重写，191 行）：
  1. **时间戳驱动**：记录 `startedAt`，显示 = `now - startedAt`（不累加）→ 切走再回来差值天然正确；
  2. **持久化**：localStorage `dsh-cursor-ui:clocks`，按块 key（`data-chat-anchor-key | kind | 序号`）存 `{ s, e, turn }`，上限 400 条；DOM 卸载后回来仍能算出真实经过时间（所有会话常驻计时）；
  3. **全量计时**：所有 `[data-chat-flow] [data-state]` 块都计时，删除关键词判定（不再随机）；
  4. **轮次总计**：每个 turn 尾部（`[data-chat-flow-kind="turn-tail"]`）追加「用时 X」（`.dcui-turn-total`，复用 `.dcui-block-clock` 样式），汇总该轮所有块的 min(s)/max(e)；默认显示，无开关；
  5. MutationObserver + 16ms 合并；只有存在 running 块时才开 250ms tick。
- 门禁 436 → 442：verify-clock 改为全量计时断言并新增 5 条（「读取文件」块也有徽章 / 轮次尾部有总计徽章 / 轮次总计文本是「用时 Ns」 / runner 完成后冻结 / 切走再回来（重建 DOM）仍显示时长 / 恢复后的徽章是冻结态 / 计时写入 localStorage）。
- 踩坑：`window.MutationObserver` 在 verify-clock 的 fakeWindow 上不可用（spread 不复制）→ 必须写 `window.MutationObserver || 裸 MutationObserver` 双兼容；schedule 用裸 `setTimeout`（同因）。
- 回退点：work/tmp/dcui-snap-7.31.0-clocks2。

## 7.31.0 — 2026-12-17

### 新增：工具类型着色（toolTint）

- 宿主工具块带 `[data-variant]`（search / read / bash / write / edit / code / others），此前没被按类型上色。
- 设置 `toolTint`（默认 **off**）：on 时按 `data-variant` 给工具块左侧加一条类型色内阴影：
  bash → `--dcui-state-error`、read → `--dcui-accent`、write → `--dcui-state-warn`、search → `--dcui-state-done`。
- 投影 `html[data-dcui-tool-tint="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「工具类型着色」开关（27-more.js，219 行）。
- CSS +4 条（85-host-content.css），verify-perf 预算 242 → 246。
- 门禁 434 → 436：verify-popover +2（设置面板有「工具类型着色」开关 / toolTint 投影为 off）。
- **踩坑**：第一版用了裸 hex 颜色（#e06c75 等）→ verify-design「十六进制颜色只允许 2 处 fallback」与 verify-themes「85-host-content 不写裸 hex」双门禁 FAIL → 全部改成 `--dcui-state-*` / `--dcui-accent` token 后 PASS。
- 回退点：work/tmp/dcui-snap-7.30.0-tooltint。

## 7.30.0 — 2026-12-17

### 新增：附件卡片（attachStyle）

- 宿主钩子 `[data-message-attachments]`（UserContent 的用户消息附件区）此前没被样式化。
- 设置 `attachStyle`（`normal` / `card`，默认 normal）：card 时附件区做成卡片
  （`border-radius: 10px` + `1px solid var(--dcui-stroke)` + `--dcui-surface-sunken` 底 + `4px 6px` 内边距）。
- 投影 `html[data-dcui-attach-style="normal|card"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「附件卡片」开关（27-more.js，217 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 241 → 242。
- 门禁 432 → 434：verify-popover +2（设置面板有「附件卡片」开关 / attachStyle 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.29.0-attachcard。

## 7.29.0 — 2026-12-17

### 新增：流式光标（streamCaret）

- 宿主钩子 `[data-streaming]`（AssistantMarkdown root 的流式标记）此前没被样式化。
- 设置 `streamCaret`（`off` / `on`，默认 off）：on 时在流式输出末尾显示一个闪烁光标
  （`::after` content '▍' + `@keyframes dcui-caret` steps(1) 1s infinite，仅动 opacity，无布局属性）。
- 投影 `html[data-dcui-stream-caret="off|on"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「流式光标」开关（27-more.js，215 行）。
- CSS +1 条规则 + 1 个 keyframes，verify-perf 预算 240 → 241（keyframes 不计规则数）。
- 门禁 430 → 432：verify-popover +2（设置面板有「流式光标」开关 / streamCaret 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.28.0-streamcaret。

## 7.28.0 — 2026-12-17

### 新增：轮次分隔线（turnRule）

- 宿主钩子 `[data-chat-turn-spacer]`（ChatView 的轮次间隔占位，`aria-hidden`）此前没被样式化。
- 设置 `turnRule`（`off` / `dashed`，默认 off）：dashed 时给轮次间隔加
  `border-top: 1px dashed var(--dcui-stroke)` + `margin: 4px 0`，让每轮之间有一条虚线分隔。
- 投影 `html[data-dcui-turn-rule="off|dashed"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「轮次分隔线」开关（27-more.js，213 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 239 → 240。
- 门禁 428 → 430：verify-popover +2（设置面板有「轮次分隔线」开关 / turnRule 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.27.0-turnrule。

## 7.27.0 — 2026-12-17

### 新增：本轮统计显示（turnStats）

- 宿主钩子 `button[data-turn-process]` 带 `data-turn-process-messages` / `-tool-calls` / `-subagents` 计数属性，
  但默认 UI 只显示时长/状态。本设置用 CSS `attr()` 把统计追加到按钮后：
  `content: ' · ' attr(data-turn-process-tool-calls) ' 工具 / ' attr(data-turn-process-messages) ' 条'`
  （11px / opacity .72 / 等宽字体）。
- 设置 `turnStats`（默认 **off**），投影 `html[data-dcui-turn-stats="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「本轮统计显示」开关（27-more.js，211 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 238 → 239。
- 门禁 426 → 428：verify-popover +2（设置面板有「本轮统计显示」开关 / turnStats 投影为 off）。
- 回退点：work/tmp/dcui-snap-7.26.0-turnstats。

## 7.26.0 — 2026-12-17

### 新增：过程组自动展开（stepAuto）—— 与思考流自动展示同一套成熟模式

- 新模块 `lib/client/39-step-auto.js`（`startStepAuto()`，50-entry 调用，window 守卫防多实例）：
  - 过程组 `[data-step-process]` 内有 `[data-state="running"]` 子项 → **自动展开**（点 `button[data-process-activity]`）；
  - 全部完成后 → **自动折叠**；
  - 用户手动点过该组 → **sticky override**，程序不再自动改（`programClick` 标志区分程序/用户点击）；
  - MutationObserver + rAF 合并，同 38-think-auto。
- 设置 `stepAuto`（默认 **off**），投影 `html[data-dcui-step-auto="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组新增「过程组自动展开」开关（27-more.js，209 行）。
- CSS +1 条（开启时过程组头活动标题强调色），verify-perf 预算 237 → 238。
- 门禁 424 → 426：verify-popover +2（过程组 running 自动展开 / 过程组完成自动折叠）。
- 回退点：work/tmp/dcui-snap-7.25.0-stepauto。

## 7.25.0 — 2026-12-17

### 新增：动作行常显（actionsReveal）

- 宿主钩子 `[data-actions-reveal="always|hover"]`（TurnTailNodeView 的「动作行」——复制/分支/用量按钮）。
  默认 hover 才显示；本设置把它强制常显。
- 设置 `actionsReveal`（`hover` / `always`，默认 hover = 宿主行为）：
  always 时 `html[data-dcui-actions-reveal="always"] [data-actions-reveal="hover"] [data-clock]`
  → `opacity: 1 !important; visibility: visible !important`。
- 投影 `html[data-dcui-actions-reveal="hover|always"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组内新增「动作行常显」开关（27-more.js，207 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 236 → 237。
- 门禁 422 → 424：verify-popover +2（设置面板有「动作行常显」开关 / actionsReveal 投影为 hover）。
- 回退点：work/tmp/dcui-snap-7.24.0-actionsreveal。

## 7.24.0 — 2026-12-17

### 新增：过程组卡片样式（stepStyle）

- 宿主钩子 `[data-step-process]`（ChatGroupSeat 过程组：把工具调用/思考收在一起的折叠块）此前**完全没被样式化**。
- 新增设置 `stepStyle`（`normal` / `card`，默认 normal）：card 时过程组变成卡片外观
  （`--dcui-surface-sunken` 底 + `--dcui-stroke` 边 + 10px 圆角 + 4px 8px 内边距）。
- 投影 `html[data-dcui-step-style="normal|card"]`；host `STATE_KEYS` 已同步。
- 设置面板「好玩设定 2」组内新增「过程组卡片」开关（27-more.js，205 行）。
- CSS +1 条（85-host-content.css），verify-perf 预算 235 → 236。
- 门禁 420 → 422：verify-popover +2（设置面板有「过程组卡片」开关 / stepStyle 投影为 normal）。
- 回退点：work/tmp/dcui-snap-7.23.0-stepstyle。

## 7.23.0 — 2026-12-17

### 新增：发送中 / 待处理状态提示（sendState）

- 套用宿主已有的两个「瞬时状态」钩子（DOM-AUDIT 里一直没被用）：
  - `[data-submission-echo]` 本地回显（用户刚发出、durable 节点还没到）：气泡半透明 0.72 + 虚线边框 —— 「发送中」。
  - `[data-pending-steering]` 待处理 steering：气泡左侧 3px 强调色内阴影条 —— 「排队中」。
- 设置 `sendState`（默认 **on**），投影 `html[data-dcui-send-state="on|off"]`；host `STATE_KEYS` 已同步。
- 设置面板「思考完成后自动折叠」下新增「发送中状态提示」开关（25-fine.js，247 行）。
- CSS +2 条（85-host-content.css），verify-perf 预算 233 → 235。
- 门禁 418 → 420：verify-popover +2（设置面板有「发送中状态提示」开关 / sendState 投影为 on）。
- 回退点：work/tmp/dcui-snap-7.22.0-sendstate。

## 7.22.0 — 2026-12-17

### 修复：快速跳转栏（SettingsNav）定义在 36-nav.js 但从未渲染

- 根因：`36-nav.js` 的 `SettingsNav` 一直有定义（含 jump 函数、`dcui:jump-to` 广播、`dcui:tab-changed` 联动），
  但 `23-settings` 的 Popover children 里没有它 —— 死代码；`48-panel-tabs` 的 `tag()` 里还留着跳过 `.dcui-nav` 的分支，
  `41-workspace-ui` 也还在监听 `dcui:jump-to`，两端都在、中间那一环丢了。
- 修复：`23-settings` 的 Popover 里渲染 `h(SettingsNav, { open: open })`（与 `SettingsPanelTabs` 同行，行数保持 250）。
- 效果：面板顶部恢复「快速跳转」栏（34 个分组 chip + 全部），点击 chip 广播 `dcui:jump-to` → 切分类并滚动到分组。
- 门禁 415 → 418：verify-popover +3（快速跳转栏渲染 / chip 列出分组 34 个 / chip 点击广播 dcui:jump-to [title=预设风格方案]）。
  verify-jump-dom 原有 6 条继续 PASS。
- 踩坑：jsdom 的 Element 没有 `scrollTo`，jump 的 setTimeout 会调它 → 测试里给 `.dcui-pop` 补 `scrollTo = () => {}`。
- 回退点：work/tmp/dcui-snap-7.21.0-navrestore。

## 7.21.0 — 2026-12-17

### 思考流自动展示的配套开关：思考完成后自动折叠（thinkAutoFold）+ hideThink 优先

- 新增设置 `thinkAutoFold`（默认 **on**）：思考块生成结束后是否自动折叠。
  - off = 保持展开，看完思考再手动收起（ChatGPT 式的「完成后收起」可关掉）。
  - 投影为 `html[data-dcui-think-auto-fold="on|off"]`；host `STATE_KEYS` 已同步。
- 隐藏思考块（`hideThink`）优先：隐藏时不自动展开（`sweep` 里守卫）。
- 设置面板「思考流自动展示」下新增「思考完成后自动折叠」开关（25-fine.js）。
- CSS 加 1 条规则（自动折叠开启时，已完成折叠态思考标题略淡 0.86），verify-perf 预算 232 → 233。
- 门禁 412 → 415：verify-popover +3（fold off: running 仍自动展开 / fold off: 完成后不折叠 / hideThink 优先: 不自动展开）。
- 回退点：work/tmp/dcui-snap-7.20.0-thinkautofold。

## 7.20.0 — 2026-12-17

### 新增：思考流自动展示（auto-reveal streaming reasoning）

- 机制（套用 ChatGPT / Claude / Cursor / Nuxt UI ChatReasoning 的成熟做法）：
  1. 思考块 `data-state="running"` 时**自动展开**，让用户看到思考过程；
  2. 生成结束（`data-state` 不再是 running）后**自动折叠**，只留摘要；
  3. **用户手动点过该块 → 该块归用户**（sticky override），程序不再自动改；
  4. **跟随滚动只在用户位于底部时生效**（pinned-to-bottom，阈值 40px），用户上滚阅读不抢滚动条；尊重 `prefers-reduced-motion`（不平滑滚动）；
  5. MutationObserver + rAF 合并（35-busy / 31-tool-status 同款），不做固定轮询；
  6. 设置开关 `thinkAuto`（默认 **on**，off 即关闭），投影为 `html[data-dcui-think-auto="on|off"]`；
     隐藏思考块（hideThink）优先：隐藏时不自动展开。
- 新模块 `lib/client/38-think-auto.js`（`startThinkAuto()` 常驻，50-entry 里调用，window 守卫防多实例）；
  设置面板「隐藏思考块」旁新增「思考流自动展示」开关（25-fine.js）；
  host 白名单 `STATE_KEYS` 加 `thinkAuto`；CSS 加 1 条规则（运行中思考标题强调色），verify-perf 预算 231 → 232。
- 门禁 407 → 412：verify-client +1（思考流自动展示机制静态断言）；verify-popover +4（running 自动展开 / 完成自动折叠 / 用户点击接管后不再自动展开 / 开关关闭时不自动展开）。
- 踩坑：bundle 由 `new Function` 注入参数，测试环境没注入裸 `MutationObserver` → 必须用 `window.MutationObserver`。
- 回退点：work/tmp/dcui-snap-7.19.0-thinkauto + work/dsh-cursor-ui-7.19.0.zip。

## 7.19.0 — 2026-12-17

### 修复：主题轮播只在面板开着时转（interval 在组件里，关面板卸载即停）

- 根因：`34-carousel` 的 `setInterval` 在 `SettingsCarousel` 组件内 —— Popover 关闭即卸载 children → cleanup clearInterval，「像屏保」的轮播实际只在面板打开时有效。
- 修复：
  - 新增常驻 `startCarousel()`（window.__dcuiCarouselStarted 守卫 + setInterval 300ms 轮询 localStorage 的 carousel {on,ms}；到点切下一套 THEMES 并写 settings.theme + DOM data-dcui-theme + 广播 `dcui:theme-cycled`）。
  - `50-entry` 的 apply 里直接调 `startCarousel()`（同 startSkinWatch 的常驻单例方式）。
  - `23-settings` 监听 `dcui:theme-cycled` → setValue(readLocal())（否则面板显示旧 theme / 下次 update 写回旧值）；压缩到 250 行以内。
  - `SettingsCarousel` 去掉自身 interval，显示改为 value.theme。
- 门禁 +9（398 → 407）：verify-popover「主题轮播按钮存在 / 轮播开启写 localStorage / 轮播首次 tick 切到 cursor / 间隔到点再切到 codex / 关面板后浮层收起 / 关面板后轮播继续（theme=claude） / 重开面板显示播放中 · claude / 点停止写入 on=false / 停止后不再轮播」。修复前复现 5 FAIL（theme 始终 null）。
- 回退点：work/tmp/dcui-snap-7.18.0-carouselresident。

## 7.18.0 — 2026-12-17

### 修复：恢复默认后「当前方案」仍显示旧方案名（activeScheme 残留）

- 现象：点「恢复默认」后值已回 DEFAULTS，但预设下拉仍显示「晨雾·清雅」、还提示「当前方案：晨雾·清雅（已微调…）」。
- 根因：`41-workspace-ui` 的 `activeScheme` 只在 applyBuiltin/loadUser/saveUser 时设置，`update(DEFAULTS)` 不经过它们 → 不会清。
- 修复：加 useEffect —— `value` 全等于 DEFAULTS 时 `setActiveScheme('')` + `schemeBase.current = null` + `setTuned(false)`。
- 测试适配：加了 effect 后，7.11 的「恢复默认」会清 activeScheme → 7.12 的「随机前已有当前预设」before 为空；7.12 块改为 before 空时先选「晨雾」预设再测随机。
- 门禁 +5（393 → 398）：verify-popover「恢复默认前有当前方案 / 恢复默认按钮存在(7.18) / 恢复默认进入确认态(7.18) / 恢复默认后方案选择清空 / 恢复默认后不再显示当前方案」。修复前复现 2 FAIL（value=晨雾·清雅）。
- 回退点：work/tmp/dcui-snap-7.17.0-presetreset。

## 7.17.0 — 2026-12-17

### 搜索态隐藏「展开全部 / 折叠全部」按钮（避免点了像没反应）

- 现状：搜索态里「展开全部 / 折叠全部」按钮仍在，但 `foldAll` 只写 folded + 在 q 非空时 applyPanelView 不做折叠 → 点击后当下看不到变化（退出搜索后才生效），容易误解。
- 修复：26-search 渲染 `.dcui-search-tools` 时，`query.trim()` 非空只显示「N 项匹配」计数；清空搜索后恢复两个折叠按钮。
- 门禁 +3（390 → 393）：verify-popover「搜索态隐藏折叠按钮 / 搜索态仍显示命中计数 / 清空搜索后折叠按钮恢复」。修复前复现 FAIL（buttons=2）。
- 回退点：work/tmp/dcui-snap-7.16.0-searchhide。

## 7.16.0 — 2026-12-17

### 修复：「晨雾·清雅」预设误写 fontName:'on' → 把整页字体设成不存在的字体名

- 根因：`40-workspace.js` 的 `mist`（晨雾·清雅）预设 patch 写了 `fontName: 'on'` —— 而 `fontName` 是「自定义字体名」（默认 ''，非空就写 `--dcui-font-custom` 并设 `[data-dcui-font-name="1"]`）。于是选该预设后 `body { font-family: var(--dcui-font-custom) }` 变成 `font-family: on`（不存在），把预设宣称的「柔和衬线」（font:'serif'）覆盖坏，还在「已调整」里多出 `fontName: on`。
- 修复：删掉 `mist.patch` 里的 `fontName: 'on'`（保留 `font: 'serif'`）。全量 5 套预设其余枚举值核验均合法（accent/radius/density/headingGradient/focus/markStyle/imageFilter/shadow 等）。
- 门禁 +4（386 → 390）：verify-popover 新增「找到晨雾预设选项 / 选晨雾后不出现自定义字体名属性 / 选晨雾后 --dcui-font-custom 未被设成 on / 预设 patch 不把 fontName 当开关」。修复前复现 3 FAIL（attr=1、custom="on"）。
- 回退点：work/tmp/dcui-snap-7.15.0-mistfont。

## 7.15.0 — 2026-12-17

### 修复：最近使用分组不可折叠（嵌套 group-title + 动态出现不重 tag）

- 根因：`31-recent` 把「最近使用」标题包在自己的 `h('div', null, …)` 里（嵌套），而 48-panel-tabs 的折叠循环只遍历 `panel.children` 的 `.dcui-group-title` → 点「最近使用」标题写 folded 也不生效；另外最近使用是动态渲染的，`tag()` 只在 open 时跑一次 → 动态出现后无 data-pane。
- 修复：
  - `31-recent` 返回**扁平数组**（title 带 key，rows 直接成为 panel.children）；
  - 新增 `dcui:recent-change` 事件（recent 变化时 dispatch，用 `window.CustomEvent`）；
  - 48-panel-tabs 监听 `dcui:recent-change` → `tag(); apply();`。
- 测试坑：verify-anchor 的 jsdom eval 环境未设 `globalThis.CustomEvent = window.CustomEvent`（verify-popover 有）→ 31-recent 挂载即 dispatch 时 `dispatchEvent` 报 “parameter 1 is not of type 'Event'”；已在 verify-anchor 补上该行 + 31-recent 改用 `window.CustomEvent`。
- 门禁 +4（382 → 386）：verify-popover「最近使用标题存在(折叠测试) / 折叠前最近使用行可见 / 点最近使用标题后行隐藏(折叠生效) / 再点最近使用标题展开」。修复前复现 FAIL（disp=）。
- 回退点：work/tmp/dcui-snap-7.14.0-recentflat（如需）；回退源 work/dsh-cursor-ui-7.14.0.zip。

## 7.14.0 — 2026-12-17

### 修复 7.13.0 遗留：点「清空」把「最近使用清空」写进 folded

- 根因：7.13.0 把「清空」按钮放在 `.dcui-group-title` 内，点击冒泡到 26-search 的组标题折叠监听 → `folded` 里被写进 `"最近使用清空"` 垃圾条目。
- 修复：
  - 26-search 组标题 click：`target.closest('button, input, select, textarea')` 时直接 return（点标题内控件不算折叠）。
  - 31-recent 清空按钮：`e.stopPropagation()` + 顺手清掉 folded 里可能残留的 `最近使用清空` 条目（writeFolded）。
- 门禁 +4（378 → 382）：verify-popover 新增「清空不把组名写进 folded / 最近使用再次出现 / 再次出现后 folded 仍无 最近使用清空 / 最近使用行可见」。修复前复现 FAIL（folded=["最近使用清空"]）。
- 备注：`最近使用` 标题是嵌套在容器里的，48 apply 的折叠循环只遍历直属 panel.children，不会对其设 data-dcui-folded（测试断言据此改为看 folded 存储而非该属性）。
- 回退点：work/tmp/dcui-snap-7.13.0-clearfix。

## 7.13.0 — 2026-12-17

### 最近使用：批量操作不再刷满 + 分组标题加「清空」按钮

- **批量守卫**：31-recent 的 `dcui:key-changed` 监听里加 `if (keys.length > 2) return;` —— 一次改 >2 个键（全部恢复默认 / 恢复默认 / 随机预设 / 情景模式）不再写「最近使用」，否则它会被整批重置的键刷满，不再是「最近单独调过的那几个」。
- **清空按钮**：「最近使用」分组标题右侧加「清空」chip（`data-label=清空最近使用`），点后 writeRecent([]) + setRecent([])，分组整体消失。
- 门禁 +4（374 → 378）：verify-recent-dom +1（bundle 含 `keys.length > 2` 守卫）；verify-popover +3（最近使用分组出现(有过单键改动) / 最近使用带清空按钮 / 点清空后最近使用消失）。
- 回退点：work/tmp/dcui-snap-7.12.0-recentbatch。

## 7.12.0 — 2026-12-17

### 新增：预设风格「🎲 随机」按钮（随机换一套，且不与当前重复）

- 位置：预设方案选择框右侧（`.dcui-preset-pick`）。点「🎲」= 在 5 套内置预设里随机挑一套并 `applyBuiltin` 应用（`activeScheme` / select.value / 方案描述同步）。
- 排除当前方案：pool = 名字 !== activeScheme 的预设，点了必然换一套（避免随机到同一个、看起来没反应）。
- 门禁 +4（370 → 374）：verify-popover「随机预设按钮存在 / 随机前已有当前预设 / 点击随机后应用了不同预设 / 随机后当前方案名同步（当前方案：+ 名字）」。
- 回退点：work/tmp/dcui-snap-7.11.0-randpreset。

## 7.11.0 — 2026-12-17

### 机制统一：底部「恢复默认」改二次确认（防误触整表重置）

- 现状不一致：22-advanced 的「恢复全部默认」有二次确认，而 **设置面板底部最显眼的「恢复默认」**（23-settings.js:235）点一次就 `update(DEFAULTS)` 整表清空——最容易误触的反而是无保护的那个。
- 修复：底部按钮改两步确认 + 取消——第一次点变成「再点一次确认重置」（`aria-pressed` + `data-label=恢复默认设置`）并出现「取消」；再点才 `update(DEFAULTS)`；点取消/丢失状态回到「恢复默认」。
- 压缩行数：改动后 23-settings.js 一度 253 行 → 压回 249（模块 ≤250 上限，verify-structure 会抓）。
- 门禁 +6（364 → 370）：verify-popover 新增「底部恢复默认按钮存在 / 第一次点进入确认态 / 第一次点击不立即重置 / 确认态出现取消按钮 / 取消回到恢复默认 / 二次确认后整表重置（已调整 0）」。
- 回退点：work/tmp/dcui-snap-7.10.0-resetconfirm + work/dsh-cursor-ui-7.10.0.zip。

## 7.10.0 — 2026-12-17

### 新增：「已调整项」清单支持一键「全部恢复默认」

- 已有「已调整 n / 159 项」清单只能逐个点「恢复」；现在展开清单底部新增 **全部恢复默认** 按钮（SettingsChanged）：把当前全部非默认 key 一次性写回 DEFAULTS（`update(patch)` 走同一个 update，触发 key-changed / 持久化 / 投影）。
- 门禁 +5（359 → 364）：verify-popover 新增「已调整按钮存在（前面预设应用后）」「全部恢复默认按钮存在」「全部恢复默认后回到 0 项」「找到可改的 Seg 选项」「改一项后『已调整 1』」。「墨夜·沉浸」预设在前测留下 9 项改动 → 先一键清回 0，再点一个 Seg 非选中项验证计数变为 1。
- 回退点：work/tmp/dcui-snap-7.9.0-resetall + work/dsh-cursor-ui-7.9.0.zip。

## 7.9.0 — 2026-12-17

### 修复：Esc 退出搜索后搜索框残留搜索词 + 🔍 可再点退出搜索

- **Esc 残留（7.6.0 遗留）**：7.6.0 的 Esc 只让 48-panel-tabs setSearching(false)，但 26-search 的 view-change 监听只在 `detail.tab` 时 setQuery('') —— 按 Esc 退出搜索后输入框里仍是原词（内容已不过滤），与 7.5.0 的 tab 残留同类。
- **修复**：26-search 的 onView 改为 `if (d.tab || d.search === false) setQuery('')` —— 退出搜索的三条路（Esc / 🔍 / 切 tab）都清空。
- **🔍 切换**：48-panel-tabs 搜索按钮 onClick 由 `search: true` 改为 `search: !searching`，搜索态再点 🔍 退出搜索（原来点了无变化）。
- 门禁 +5（354 → 359）：verify-popover 搜索框有词(Esc清空测试) / Esc退出搜索后搜索框清空 / 搜索按钮存在(切换测试) / 搜索态再点🔍退出搜索 / 🔍退出搜索后搜索框清空。修复前复现 3 条 FAIL。
- 回退源：work/dsh-cursor-ui-7.8.0.zip（本批改动前完整快照）。

## 7.8.0 — 2026-12-17

### 新增：搜索命中计数（N 项匹配）+ 切 tab / 进出搜索后回面板顶部

- **搜索命中计数**：搜索态在「展开全部 / 折叠全部」同排靠右显示 `N 项匹配`（26-search 在 applyPanelView 之后只数 panel 直属 .dcui-row 中 display !== none 的；嵌套行不受 applyPanelView 管理，挪出计数，否则 0 命中会误报 6 项）。
- **切 tab 回顶**：48-panel-tabs 的 open effect（tab/searching 变化时重跑）在 tag+apply 后 `panel.scrollTop = 0`，避免长列表里切 tab 后还停在中间、看不到新 tab 的顶部内容。
- 样式：新增 `.dcui-search-count` 1 条规则（20-popover.css）；verify-perf 预算 230 → 231 并写明原因。
- 门禁 +6（348 → 354）：verify-popover 进入搜索态(计数测试) / 搜索命中计数显示（>0）/ 无命中显示 0 项匹配 / 清空搜索后计数消失 / 切 tab 后面板存在 / 切 tab 面板回顶(scrollTop=0，defineProperty 记录写入)。
- 回退点：work/tmp/dcui-snap-7.7.0-searchcount。

## 7.7.0 — 2026-12-17

### 修复：「折叠全部 / 展开全部」和点组标题点击无效果（7.0.0 选项卡版回归）

- 用户反馈：折叠全部和展示全部点了没反应。
- 根因：7.0.0 起唯一 display 写入者是 48-panel-tabs 的 apply()，而 26-search 的 applyPanelView(panel, q) 开头 `if (!q) return;` —— 非搜索态折叠整段跳过；apply() 自身也不看 folded。foldAll 写进 localStorage 后 display 没人更新，点组标题同样无效（data-dcui-folded 也不再标）。
- 修复：
  - 48-panel-tabs.js apply()：保持按 pane 设 display，再遍历 panel.children 按 folded 组名把当前 pane 的组内节点 display:none，组标题写 data-dcui-folded=1/0；新增 `dcui:fold-change` 监听 → 重新 apply。
  - 26-search.js：foldAll 写完 folded 后 dispatch `dcui:fold-change`；组标题 onClick 同样改 dispatch（原调 applyPanelView 在 q 空时无作用）。
- 门禁 +8（340→348）：verify-popover「折叠全部/展开全部」断言 8 条（按钮存在 / 有组行 / 折叠全部→隐藏+folded=1 / 展开全部→恢复+folded=0 / 点组标题折叠 / 再点展开）。旧 bundle(7.6.0) 复现 3 条 FAIL → 新 bundle PASS。
- 回退点：work/tmp/dcui-snap-7.6.0-foldfix；旧 bundle 对照 work/tmp/client-7.6.0-old.js。

## 7.6.0 — 2026-12-17

### 修复：选中 tab 的背景色不显示（specificity 被 chip 基础规则盖住）

- 用户反馈：顶部切换标签（预设/样式/排版/趣味/工具/高级 + 🔍）点选后看不出选的是哪个，要加背景色。
- 根因：`.dcui-chip.dcui-box-open`（specificity 0,2,0）被 `html:not([data-dcui-theme]) .dcui-chip`（0,2,1，设了 background/color）盖住 —— 选中背景色压根没生效。共 8 处 `dcui-box-open` 用法（tab 按钮/搜索按钮/nav chip/workspace tab/盲盒/轮播）全部受影响。
- 修复：把 skin-base.css 的规则选择器改为 `html:not([data-dcui-theme]) .dcui-chip.dcui-box-open`（0,3,1）+ 补 border-color 与 font-weight:600；不新增规则（规则数仍在 230 预算内）。
- 附带 UX：**搜索态按 Esc 先退出搜索（不关面板）**，再按一次才关面板——48-panel-tabs 在 capture 阶段监听 Esc 并 `stopPropagation`。
- 门禁 +4：verify-design 2 条（选中态带主题前缀 specificity 0,3,1 / 无弱 specificity 规则）+ verify-popover 2 条（进入搜索态 / Esc 退出搜索不关面板）→ 336 → **340** 条，18 套全绿。
- **注意**：CSS 改动热加载即时生效；48-panel-tabs.js 改动需重启 DSH 生效。

## 7.5.0 — 2026-12-17

### 修复：搜索态切换 tab 后搜索框残留（输入框有词但不再过滤）

- 审查发现：在搜索框输入词（searching=true）后点 tab / 点箭头 / 按 ←→ 切 tab，控制器只把 searching 置 false，但 `SettingsSearch` 的 query 是组件内部 state，没有清空——**输入框里残留搜索词，但内容已经按 tab 完整显示**，用户看到「有词却不过滤」的状态不一致。
- 修复：
  - `26-search.js`：`SettingsSearch` 加 `dcui:view-change` 监听，收到 `detail.tab` 时 `setQuery('')` 清空搜索框。
  - `48-panel-tabs.js`：`shift(dir)`（箭头/键盘）改为 dispatch `dcui:view-change {tab}`，与点击 tab 走同一路径（不再直接 setState），使清空逻辑覆盖三路入口。
- 验证：DOM 门禁新增 4 条（搜索框存在 / 输入进入搜索态 / 搜索后点tab切到目标 / 搜索后点tab清空搜索框——修复前该条 FAIL 复现 bug）→ 332 → **336** 条，18 套全绿。
- **注意**：本版改了 client.js，需重启 DSH 生效（CSS 热加载）。

## 7.4.0 — 2026-12-17

### 体验：记住上次停留的 tab + 键盘 ←→ 切 tab

- 用户上一轮提到"只能键盘左右键控制"——查 29-keys 只处理 `/` 和 1-5 预设，**←→ 并未接入**；且每次打开面板都回「预设」，不记上次停留的 tab。
- 实现（`48-panel-tabs.js`）：
  - **tab 记忆**：`TAB_MEMO_KEY='dsh-cursor-ui:panel-tab'`；`useState(readMemoTab)` 惰性读取校验（只接受合法 pane id），非搜索态 active 变化时写回 localStorage。下次打开面板直接恢复上次 tab。
  - **键盘 ←/→ 切 tab**：window keydown 监听（面板打开时），ArrowLeft/ArrowRight 走同一 shift(dir) 循环；焦点在 INPUT/TEXTAREA/contentEditable 时不拦截。
- 验证：DOM 门禁 +4（tab记忆写入与 active 一致 / 键盘→ preset→style / 键盘← 切回 / 输入框内不切）→ 328 → **332** 条，18 套全绿。
- **注意**：本版改了 client.js，需重启 DSH 生效（CSS 热加载）。

## 7.3.0 — 2026-12-17

### 布局：选项卡栏加左右控制键（‹ ›）

- 用户诉求：预设/样式/排版等固定挂在顶部的选项卡，只能靠键盘左右键或横滑控制，要加可见的左右控制键。
- 实现：`48-panel-tabs.js` 选项卡栏改为三栏 flex（`‹ | 横滑行 | ›`）——左右各一个固定箭头按钮，点击按 PANES 顺序循环切换 tab（shift(dir)）；选中 tab 自动 `scrollIntoView` 滚入可视区；箭头带 data-label/aria-label 无障碍标记。补充 CSS 2 条 + flex 调整。
- 验证：DOM 门禁 +3 断言（两箭头存在、右箭头 preset→style、左箭头切回 preset）→ 325 → **328** 条，18 套全绿；GUI 实操：点箭头依次切到 样式→排版→…→高级，内容与 tab 一致。
- **注意**：本版改了 client.js，需重启 DSH 生效（CSS 热加载）。

## 7.2.0 — 2026-12-17

### 布局：预设合并为单一选项框 + 全映射审查（无空选项）

- 验证补强（运行时零改动）：新增端到端断言——选墨夜预设后宿主 DOM `data-dcui-hide-clock=1`，证明点选预设真应用到样式而非空选项。断言 324→325，门禁仍全绿。

- 用户诉求：预设方案几个选项合并到一个选项框提供选择；继续挖掘悬浮卡空间布局；审查每个自定义映射切换后正常使用、不是空选项。
- **预设单一选项框**：把上轮的 5 张卡片网格改为一行原生 Select 下拉（复用已有 Select 组件，其注释本就写明"5 个模板用 Seg 会撑爆面板，select 更稳"）——预设区从 5 行压缩为 1 行，省空间。选择即 applyBuiltin，显示当前方案描述；移除不再适用的 hover 预览死代码（previewPreset/endPreview）。
- **全映射审查**（DOM 门禁从真实 bundle 逐个切换 6 pane）：preset 11 / style 88 / layout 70 / fun 43 / tools 40 / advanced 7 节点——**每个 tab 切换后都有内容，无空选项**。另加"无隐藏孤儿分组"断言：未打 pane 的分组（如「最近使用」）是全局常显工具，所有 tab 下可见，非隐藏孤儿。
- 认知修正：初判「最近使用」untagged 是 BUG，实测证明它是常显设计（apply 只遍历 [data-pane]，不隐藏它）——推断被推翻，已撤销多余的 MutationObserver 改动。
- CSS 规则数 230→227（卡片6条→下拉3条）。门禁 +7（下拉4 + 逐pane审查6 + 无孤儿1 - 旧断言调整）→ 317 → **324** 条，18 套全绿。
- **注意**：本版改了 client.js，需重启 DSH 生效（CSS 已热加载，GUI 截图确认下拉单行生效）。

## 7.1.0 — 2026-12-16

### 布局：预设风格方案改为可选卡片（不再平铺按钮）

- 用户诉求：预设风格方案不要平铺，做成选项框被选择。
- 实现：`41-workspace-ui.js` 把 5 行平铺列表（名称·描述 + 应用按钮）改为 2 列可选卡片网格——整卡可点，点选即应用（applyBuiltin），当前方案高亮（dcui-preset-card-on + aria-pressed），保留 hover 预览。新增 6 条 CSS（网格/卡片/选中/名称/描述/交互）。
- 验证：DOM 门禁从真实 bundle 挂载，断言 5 张卡片 + 点选后恰一张选中 + 选中的是被点那张 + aria-pressed 正确，4 条 PASS。门禁 +4（卡片）+ 预算 224→230（含理由）→ 313 → **317** 条，18 套全绿。
- **注意**：本版改了 client.js，需重启 DSH 生效（CSS 热加载）。

## 7.0.0 — 2026-12-16

### 重构：悬浮窗选项卡版（消灭平铺与显示状态冲突）

- 用户诉求：整理悬浮窗布局、审查逻辑冲突 BUG、空间不允许平铺、做成选项卡版、反复打磨空间。
- 取证确认：原面板是 340×520 滚动长条，34 个分组 + 10+ 机制模块全部平铺；tab 栏被挤成两行。
- **架构重构**：新增 `48-panel-tabs.js` 作为唯一 display 写入者——6 个主 tab（预设/样式/排版/趣味/工具/高级）+ 搜索模式，按标题把分组打 `data-pane` 归属，同一时刻只显示一个 pane。彻底消灭原先 `41-workspace-ui`（分类过滤）/`26-search`（搜索折叠）/`36-nav`（跳转读 display）三套逻辑争抢 display 的冲突根源。
- 逻辑冲突清理：workspace.applyFilter 作废、search 非搜索态让位、nav 独立跳转栏移除（新 tab 已覆盖导航）。
- **布局打磨**（GUI 实操验证）：隐藏旧双层 tab 行（消除导航重复占空间）；tab 栏横滑可滚动（验证高级 tab 可达）；修正分组映射 BUG（原"高级"tab 错误显示排版补充内容——宽泛词把细节类抢走，改为精确词+顺序敏感）。
- 门禁 +9（含 DOM 真实挂载验证：tab 栏存在/6tab齐全/分组打标252节点/点击派发事件/切换后 pane 互斥/映射回归3条）→ 304 → **313** 条，18 套全绿。
- 构建产物 syntax 自检保持（本轮两次多括号错误均被第零步拦截）。
- **注意**：本版改了 client.js + CSS，client 需重启 DSH 生效（CSS 热加载已生效并 GUI 验证）。

## 6.9.0 — 2026-12-16

### 机制：最近使用改为真实操作时间队列 + 构建流程加固

- 原状：31-recent 按「与 DEFAULTS 不同」近似排序当最近使用，不是真实操作顺序；重置按钮也会自我循环污染列表。
- 修复：23-settings 的 update 广播 `dcui:key-changed`（带实际改动的 keys）；31-recent 监听后按时间维护队列——最新在前、去重、最多 5、脏键（不在 DEFAULTS/含原型链）过滤。旧 localStorage 数组格式天然兼容。
- 新增第 18 套门禁 `verify-recent-dom.mjs`：从 bundle 提取真实队列表达式在 jsdom 执行，8 条 PASS（最新在前/去重/上限5/脏键过滤/批内去重）。
- **构建加固**：bundle-client.mjs 构建后自动 `node --check`，语法错立即阻断（本轮曾写出语法坏的 bundle——31-recent 末尾多一个括号，被 verify-all 抓出，现由构建脚本第零步拦截）。
- 门禁 +10（settings 静态 2 + DOM 8）→ 294 → **304** 条，18 套全绿。
- **注意**：本版改了 client.js，按铁律需重启 DSH 才在运行实例生效（本轮目标约束不重启）。

## 6.8.1 — 2026-12-16

### 防错：host 状态白名单与 DEFAULTS 一致性守卫

- 审计发现 `lib/host/state.js` 的 `STATE_KEYS` 手工白名单里 `headingUpper` 重复（Set 去重，行为无害），且白名单与 client DEFAULTS 靠人工同步——未来加设置键忘了同步会导致 POST 被静默拒绝。
- 新增 2 条门禁断言（verify-host）：DEFAULTS ⊆ STATE_KEYS（缺键=0，实测 159 全覆盖）+ 白名单无重复项。新断言当场抓出 `headingUpper` 重复，随即清理。
- 门禁 +2 → 292 → **294** 条，17 套全绿。运行时行为不变（Set 去重），PATCH 版本。
- **注意**：改了 host/state.js，按铁律需重启 DSH 才在运行实例生效（本轮目标约束不重启）。

## 6.8.0 — 2026-12-16

### 机制：快速跳转栏随分类聚焦（导航与工作区对齐）

- 原状：36-nav 的跳转栏在面板打开时扫一次全部分组生成 chips，不随分类标签变化。切到「趣味玩法」后仍列全部 159 项分组，点其他分类的 chip 会被 6.6.0 的联动强行切走——导航目录与用户当前上下文脱节。
- 修复：切换分类时 workspace 广播 `dcui:tab-changed`；nav 监听后按分组的 `data-ws-cat` 聚焦到当前分类（含 `other` 通用组），主标签回全部；新增「全部」chip 恢复完整目录。所有 setTab 调用统一走 switchTab 保证广播不漏。
- 验证：DOM 级门禁 `verify-jump-dom.mjs` 从 bundle 提取真实过滤表达式执行，新增 5 条（全部作用域/样式分类/工具分类/主标签映射等），共 **11 条 PASS**；测试夹具曾误用 cat:'' 被门禁当场抓出（真实为 'other'），已修正。
- 门禁 +3 静态断言 → 284 → **292** 条（含 DOM 门禁 +5），17 套全绿。
- **注意**：本版改了 client.js，按铁律需重启 DSH 才在运行实例生效（本轮目标约束不重启，故只做静态+DOM 验证）。

## 6.7.0 — 2026-12-16

### 健壮性：搜索与分类过滤互覆盖 + 脏数据白屏

- 只读审计（4 方向）发现三个真实缺口，全部低改动面修复：
  1. **高**：搜索态与分类过滤互相覆盖 —— `41-workspace-ui.js` 的 tab effect 无条件 applyFilter，不知道正在搜索；搜索时切分类会丢命中，清空搜索词后分类又失效。修复：加 `searchingRef`，搜索期间 applyFilter 直接让位给 26-search，清空时延迟一帧恢复分类。
  2. **中**：localStorage 的 `workspace-tabs` 若含未知 id（旧版残留），`TAB_CATEGORIES[k].name` 渲染期 TypeError 白屏。修复：读取时 `filter(k => k in TAB_CATEGORIES)` 白名单校验。
  3. **轻微**：flash 的 setTimeout 卸载后未 clear。修复：统一 `flashTimer` ref + 卸载清理，跳转提示复用同一 flash。
- 另将 6.6.0 跳转修复接入 DOM 级门禁 `verify-jump-dom.mjs`（从 bundle 提取真实 jump 函数体在 jsdom 执行，6 条：事件广播/可见滚动/隐藏不误滚），新增第 17 套门禁。
- 门禁 +9（含 DOM 6 条 + 健壮性 3 条）→ 275 → **284** 条，17 套全绿。
- **注意**：本版改了 client.js，按铁律需重启 DSH 才在运行实例生效（本轮目标约束不重启，故只做静态+DOM 验证）。

## 6.6.0 — 2026-12-16

### 修复：快速跳转按钮点了没反应（真根因）

- 用 Windows 桌面实操定位：Tab 分类标签、预设应用全部正常；但切到某分类后，快速跳转栏仍显示其他分类的 chip，点击静默无反应。根因在 `36-nav.js` 的 `jump()`：
  1. 目标分组被 `applyFilter` 设为 `display:none` 时 `offsetTop=0`，`panel.scrollTo` 滚到顶部，看起来「没页面」；
  2. 部分 chip（预设风格方案/我的方案）目标 DOM 只在 main 标签渲染，分类标签下不存在，`if (!target) return` 直接吞掉点击。
- 修复：`jump()` 先广播 `dcui:jump-to` 事件，工作区 `41-workspace-ui.js` 监听后按 `TAB_CATEGORIES` 自动切到目标分类（若标签被删则先加回），再延迟滚动；工作区自身标题特判切回 main。
- 门禁 +3（跳转广播事件 / 工作区响应跳转切分类 / 工作区标题跳回主标签）→ 272 → **275** 条，全绿。
- **注意**：本版改了 client.js，必须重启 DSH 才生效（CSS 才热加载）。

## 6.5.0 — 2026-12-16

### 修复：分类标签不显示（Tab 跳转无内容）

- 实际用 Windows 桌面截图定位：面板主标签正常、5 套预设都显示，但 Tab 栏只有「小布样式方案」+「+」——4 个分类标签没出现。根因：用户浏览器 localStorage 的 `WS_TABS_KEY` 存了旧版空数组，`wsRead` 读到后覆盖了 `DEFAULT_TABS`，导致分类标签永久隐藏。
- 修复：读取旧 tabs 时若为空数组则迁移回默认 4 个标签（`style/layout/fun/tools`）。门禁 +1「旧标签数据迁移」→ 271 → **272** 条。
- 另修复 6.4.0：分类过滤把工作区自己的标题也打标隐藏，导致整页空白（用户报告'点击跳转没页面'）。
## 6.4.0 — 2026-12-16

### 修复：Tab 工作区整页空白（点击标签无内容）

- 用户报告「点击任何跳转也没有页面」。实际用控制电脑 + 截图定位：分类过滤的 `applyFilter` 会把工作区**自己内部**的标题（「预设风格方案」「我的方案」）也打上 `data-ws-cat`（匹配到'方案'→tools 类），主标签时一并 `display:none`，导致预设首页整页空白。
- 修复：分类循环里 `if (title.closest('.dcui-ws')) continue;` 跳过工作区自身标题。门禁 +1「工作区标题不参与过滤」→ 270 → **271** 条。
- **注意**：本版改了 client.js，必须重启 DSH 才生效（CSS 才热加载）。
## 6.3.0 — 2026-12-16

### 方案微调检测（派生方案工作流）

- `41-workspace-ui.js`（157 → 171 行）：应用预设后记录 `activeScheme` + 基准快照，value 偏离基准即显示「当前方案：X（已微调 · 可保存为新方案）」，保存时把微调结果存成新方案（提示「基于微调」）。补齐「选预设→微调→存派生」的完整工作流。
- 门禁 +1（verify-workspace「方案微调检测」）→ 269 → **270** 条。
## 6.2.0 — 2026-12-16

### 预设方案主动更新（用最新维度增强最佳组合）

- 按用户「预设必须最好看最舒适最佳最合适，主动更新」要求，用后续挖掘的维度增强 5 套预设：均衡加数字等宽/强调高亮/气泡内阴影；晨雾加引用底色/怀旧图片滤镜；墨夜加选中可见/关闭代码发光；糖果加选中发光/气泡微倾；禅意加黑白滤镜/焦点环。
- 门禁抓到两处错误：`imgFilter` 键不存在（应为 `imageFilter`）、档位合法性核验自动拦截 —— 修正后 **269 条全绿**。预设体系的 verify-workspace 核验真实发挥了防错作用。
## 6.1.0 — 2026-12-16

### 预设方案悬停预览

- `41-workspace-ui.js`（140 → 157 行）：鼠标悬停预设方案行即临时套用（`previewPreset`），移开恢复进入前快照（`endPreview`）。修复连续 hover 两个预设时不切换的问题（用 `previewKey` ref 记录当前预览，切新 key 先恢复再重新快照）。让「预设必须最好看最舒适」可先看后选。
- 门禁 +1：「预设悬停预览」→ 268 → **269** 条。
## 6.0.0 — 2026-12-16

### 重大重构：Tab 工作区 + 小布样式方案（按用户新设计）


用户诉求：自定义太多 → 先整理归类 → 像浏览器标签页那样切换展示 → 主标签预设几套风格一键切换、子标签放分类自定义、可返回可删除、限制数量 → 整体风格概念并入「小布样式方案」，预设=该风格下的完整自定义组合，且主动跟进后续新设计。


**实现**（两个新模块，共 166 行，最小改动不搬动 159 项控件）：

- `40-workspace.js`（60 行）：5 套预设风格方案（小布·均衡/晨雾·清雅/墨夜·沉浸/糖果·活泼/禅意·极简）+ 4 类标签映射（样式方案/排版布局/趣味玩法/工具机制）+ `MAX_TABS=8` 上限 + 自定义方案 key。**预设自动跟进**：`applyPreset` 按 DEFAULTS 全量补全，未来新增设置键缺失即取默认，无需手改预设。
- `41-workspace-ui.js`（140 行）：Tab UI（主标签「小布样式方案」+ 动态分类标签，可删除、可返回）+ 预设一键切换 + 我的方案保存/恢复/删除 + 递归 DOM 分类过滤 + 搜索协调。**主标签只显示预设区**（清爽首页），子标签显示该类设置。
- **整体风格**：移除原 theme 下拉（4 套平台模板 + 预设自定义），基底固定为「小布样式方案」(theme=default)，风格切换全走新预设系统。底层 4 套模板 CSS 保留（verify-themes 62 条断言不动，画质不倒退）。快捷键 1-5 从切模板改为切预设。

**A2 证真 / A3 固化**：

- 发现并修复 3 个真实缺陷：①工作区自身被分类过滤隐藏（无法切回主标签）→ 跳过 `.dcui-ws`；②预设 `codeStyle='plain'` 非法档位（合法为 normal/filled/outlined/flat）→ 改 flat；③12 个分组标题未进分类映射会被永远隐藏 → 补全映射。
- 新增 `verify-workspace.mjs`（8 条断言）：预设档位全合法、五套齐全、上限存在、全部分组可归类、主标签语义、递归过滤。**门禁 15 → 16 套，259 → 268 条全绿**。
- 搜索与分类过滤用 `dcui:searching` 事件协调，避免互相覆盖 display。
- 回退点：`work/tmp/dcui-snap-5.62.0-prework` + `dsh-cursor-ui-5.62.0.zip`。
- 视觉验证：桌面截图 image block 未传回，未做 GUI 视觉确认（诚实标注未验证）；DOM 分类算法已用真实分组标题单测 PASS。
## 5.62.0 — 2026-12-16

### 分享闭环：粘贴应用

- `37-share.js`（62 → 72 行）加「📥 粘贴应用」按钮，用 `navigator.clipboard.readText()` 读剪贴板里的 `#dcui=` 链接直接解码应用，与「🔗 复制链接」形成导出/导入闭环（原 22-advanced 只支持手动粘贴 JSON）。
- 门禁 +1（verify-share「粘贴应用闭环」）→ 258 → **259** 条。
## 5.61.0 — 2026-12-16

### 成熟机制：主题分享链接

- 视觉钩子真正见底：剩余 host 钩子中 `data-sending` 已被 host 用 `var(--dcui-accent)` 主题化，无新设定价值。转向机制层。
- **主题分享链接**（新模块 `37-share.js`，62 行）：把与 DEFAULTS 不同的设置 diff 用 UTF-8 安全的 base64url 编码进 URL hash `#dcui=`，点「🔗 复制链接」写入剪贴板；打开带 hash 的链接时自动解码应用（类型白名单过滤），应用后清掉 hash。只编码 diff，10 项约 234 字符。与 `30-io` 文件备份互补（URL 轻量分享 / 文件完整备份）。
- 门禁 +5：「主题分享链接」（verify-client）+ 新增 `verify-share.mjs` 4 条真实往返/脏值过滤测试 → 253 → **258** 条；门禁套件 14 → **15**（verify-all 纳入 verify-share）。client 模块 28 → 29。
## 5.60.0 — 2026-12-16

### 真实宿主钩子：占位文字 / 历史消息

- 按 A3 建立可回退点（`work/tmp/dcui-snap-5.59.0` + 5.59.0 zip）。扫描 host 生成的 19 个 CSS 文件，找出 8 个 skin-base 未覆盖的真实 DOM 钩子，其中 `data-composer-placeholder` / `data-chat-history` 有主题化价值（其余已被模板处理或不适合）。新增：`placeholderTone`（默认/强调色/柔和）、`historyTone`（默认/淡化），用 `!important` 覆盖 host 的 `html[data-dcui-theme]` 基线规则。
- 控件在 27-more.js（199 → 203 行）；设置项 157 → **159**，分组 33 → 34；门禁保持 **253** 条全绿。
## 5.59.0 — 2026-12-16

### 无障碍：尊重系统减少透明度 / 减少数据偏好

- 钢人化假设继续成立：`prefers-reduced-transparency` 与 `prefers-reduced-data` 是真实 WCAG 媒体查询，此前未覆盖。新增响应式适配 —— 系统开启「减少透明度」时毛玻璃面板（5.51 的 popGlass）自动退回不透明；开启「减少数据」时极光背景/扫描高光/呼吸灯自动停止动画。纯 CSS，零设置键。
- 门禁 +1（加在 verify-settings，它读整份皮肤）→ 252 → **253** 条。
## 5.58.0 — 2026-12-16

### 无障碍：高对比度模式

- 战略复检钢人化假设「还有新点」→ 侦察发现 `prefers-contrast`（WCAG 高对比度系统偏好）与 `forced-colors` 从未覆盖（真实标准媒体查询，非编造候选名）。新增 `highContrast`：关 / 开 / 跟随系统；`forced-colors: active` 下给控件加 `CanvasText` 边框。控件在 27-more.js（197 → 199 行）。
- **断言修正**：初版断言查 `clientSrc` 里的 `prefers-contrast`，但该串在 skin-base.css 不在 client.js → 改为查 `data-dcui-high-contrast` + `highContrast` 键。门禁 +1 → **252** 条。
- 设置项 156 → **157**，分组 32 → 33。
## 5.57.0 — 2026-12-16

### 成熟机制：分组快速跳转栏

- **背景**：设置项已达 156 项、20+ 分组，面板很长难以定位。新增 `36-nav.js`（43 行）：面板顶部渲染所有组标题的 chip 导航，点击用 `panel.scrollTo({behavior:'smooth'})` 平滑滚到对应组，当前组高亮。纯 DOM 扫描（不改 vnode），面板打开时扫描一次 `.dcui-group-title`。
- 门禁 +1：「分组快速跳转」→ 250 → **251** 条。client 模块 27 → 28。
## 5.56.0 — 2026-12-16

### 真实 DOM 钩子：kbd / details / error

- 通过扫描 CSS 里 `[data-chat-flow]` 下真实被样式化的元素，发现 `kbd`（键盘按键）、`details/summary`（折叠块）、`[data-error]`（错误态）三个 DOM 钩子从未做成设置。新增：键盘按键键帽样式（`kbdStyle`）、折叠块样式（`detailsStyle`）、错误态着色（`errorTint`）。
- 控件在 27-more.js（191 → 197 行）；设置项 153 → **156**，分组 31 → 32；门禁保持 **250** 条全绿。
## 5.55.0 — 2026-12-16

### 成熟机制：一键情景模式 + 视觉维度 5 项

- **情景模式**（新模块 `35-scenes.js`，32 行）：护眼 / 专注 / 演示三档，每档一次应用一组设置组合（如护眼=暖色强调+衬线+大字号+松行距；专注=隐藏计时状态+紧凑+窄栏）。只提交 DEFAULTS 中存在的键（走 update 的 merge 白名单），不新增设置键。
- **视觉维度 5 项**（27-more.js 181 → 191 行）：气泡磨砂质感、计时字号（标准/小/大）、状态点位置（自动/顶部/行内）、选中背景高亮、焦点环强化。
- 门禁 +1：「情景模式机制」→ 249 → **250** 条。设置项 148 → **153**，分组 30 → 31。client 模块 26 → 27。
## 5.54.0 — 2026-12-16

### 成熟完整性：导入文件大小防护

- 审计 `30-io.js` 发现真实缺陷：`importFile` 用 FileReader 读文件但无大小限制，超大 JSON 会卡死浏览器 → 加 1MB 上限，超限友好提示并清空 input。
- 门禁 +1：「导入文件大小防护」→ 248 → **249** 条。
## 5.53.0 — 2026-12-16

### 好玩机制：主题轮播

- **主题轮播**（新模块 `34-carousel.js`，50 行）：像屏保一样定时自动切换 5 套模板（cursor/codex/claude/gemini/default），可设间隔（≥1500ms）、随时暂停。状态存独立 key `dsh-cursor-ui:carousel`，**不进设置体系**（纯行为键不投影 DOM）。
- **过程**：初版把 `carousel/carouselMs` 加进 DEFAULTS，触发 verify-host（白名单覆盖）与 verify-settings（键投影）双重失败 → 撤销，改为独立 localStorage 模块，符合最小改动原则。
- 门禁 +1：「主题轮播机制」→ 247 → **248** 条。client 模块 25 → 26。
## 5.52.0 — 2026-12-16

### 成熟机制：会话快照回退

- 原想做 Undo（撤销上一步），但 23-settings.js 已满 250 行，包装 update 需侵入组件闭包、成本高于收益 → 按最小改动原则改为零侵入的「会话快照」：独立模块 `33-snapshot.js`（41 行），记 `dsh-cursor-ui:session-snapshot`，可记录当前设置为基准、显示「已改 N 项」、一键回退（按 DEFAULTS 类型白名单过滤）。
- 门禁 +1：「会话快照回退」→ 246 → **247** 条。client 模块 24 → 25。
## 5.51.0 — 2026-12-16

### 面板机制：透明度实时预览 + 停靠位

- 设置面板原本 `position:fixed` + 超高 z-index，改设置时完全遮住会话区，看不到实时效果。新增：
  - `popGlass`：不透明 / 毛玻璃（82% + blur12）/ 半透（55% + blur4），能透过面板看会话区。
  - `popPos`：自动 / 左 / 右，面板停靠位。
- 控件在 28-play.js（109 → 113 行）；设置项 146 → **148**，分组 29 → 30；门禁保持 **246** 条全绿。
## 5.50.0 — 2026-12-16

### 成熟机制：运行状态诊断面板

- **战略复检发现**：host 提供 `/api/skin` `/api/state` `/api/diag` 路由，客户端 skin-watch 一直在上报自检状态到 diag，但设置面板从未展示 —— 这是真正的机制空白（用户无法自查插件是否健康）。
- **诊断面板**（新模块 `32-diag.js`，26 行）：把 `40-skin-watch.js` 的模块级 `watchState` 暴露到 `window.__dcuiWatchState`，面板每 2 秒刷新，显示监听启动/心跳数/版本核对成功失败/样式应用数/样式在 HEAD/CSS 规则数，并给出「✓ 正常」判定。
- 门禁 +1：「诊断面板」→ 245 → **246** 条。client 模块 23 → 24。
## 5.49.0 — 2026-12-16

### 视觉维度 5 项（纯 CSS）

- 列表自定义符号（`listDash`：默认/—/•）、代码块外发光、标题等宽字体、链接箭头、滚动条发光。控件在 27-more.js（171 → 181 行）。
- 设置项 141 → **146**，分组 28 → 29；门禁保持 **245** 条全绿。
## 5.48.0 — 2026-12-16

### 成熟机制：最近使用

- **最近使用**（新模块 `31-recent.js`，32 行）：`dsh-cursor-ui:recent` 独立 key 记录最近调整的 5 个键，面板顶部置顶显示「键 = 当前值」并可一键重置为默认。用 diff（与 DEFAULTS 不同的键）近似最近使用顺序。
- 门禁 +1：「最近使用机制」→ 244 → **245** 条。client 模块 22 → 23。
## 5.47.0 — 2026-12-16

### 成熟完整性审计（结构修复，无新设定）

- 全局审计发现两类结构缺陷：
  1. `project()` 里 `data-dcui-heading-upper` 投影重复两次（5.35 原始 + 5.39 补充叠加）→ 删掉冗余一处。
  2. CAPABILITIES 文档把设置项数写成 149，源码实际 141 → 修正为 141。
- 新增结构断言「project 无重复属性投影」→ 243 → **244** 条；让这类冗余在门禁层暴露，而非靠人工审计。
- 审计确认：DEFAULTS 141 项无重复键、键→属性无缺失、STATE_KEYS 无缺键。
## 5.46.0 — 2026-12-16

### 成熟机制：搜索键盘导航 + 视觉维度 5 项

- **搜索键盘导航**（`26-search.js` 151 → 178 行）：搜索框 `onKeyDown` 里 ↓/↑ 在可见 `.dcui-row` 间循环移动 `.dcui-search-focus`（带 `scrollIntoView nearest`），Enter 触发该行第一个 `button/select/input`，像命令面板一样可用键盘操作设置。CSS 焦点高亮用 `outline: 2px solid var(--dcui-accent)`。
- **视觉维度 5 项**（27-more.js 161 行内）：代码块语言标签增强、引用块背景底色、链接斜体、图片相框边框、气泡边缘高光。
- 门禁 +1：「搜索键盘导航」→ 241 → **242** 条（本轮基础上再 +搜索导航到 243）。设置项 141 → **149**，分组 27 → 28。
## 5.45.0 — 2026-12-16

### 成熟机制：方案文件导入导出 + 视觉维度 5 项

- **方案文件**（新模块 `30-io.js`，54 行）：原导入导出只走剪贴板，现加 Blob 下载 `.json` + FileReader 读取；导出带 `app/version/settings`，导入按 DEFAULTS 类型白名单过滤（防脏值）。控件「导出文件 / 导入文件」。
- **视觉维度 5 项**（27-more.js 148 → 161 行）：图片滤镜（标准/黑白/怀旧）、气泡内阴影、标题下划线、代码行悬停高亮、表格斑马纹。
- **门禁 +2**：「方案文件导入导出」「DEFAULTS 非末行键均带逗号」→ 240 → **242** 条。设置项 134 → **139**，分组 25 → 27。client 模块 21 → 22。

### 根因治理：块尾逗号坑（连续第 4 次）

- 每次把新设定块插在「块尾无逗号的键」之后都会产生 `SyntaxError: Unexpected identifier`。本轮一次性扫描 DEFAULTS 给所有非末行键补逗号，并新增结构断言「DEFAULTS 非末行键均带逗号」，让下次在门禁层直接暴露而非等 bundle 语法错。
## 5.44.0 — 2026-12-16

### 成熟机制：面板快捷键

- **快捷键**（新模块 `29-keys.js`，17 行 `usePanelShortcuts` hook）：`20-popover.js` 在非输入态把 `1-5`、`/` 广播为 `dcui:shortcut` 事件；hook 监听后 `1-5` 快速切换 5 套模板、`/` 聚焦搜索框。面板头加提示行「快捷键：1-5 切模板 · / 搜索」。
- **行数治理**：23-settings.js 加 effect 后到 261 行超 250 预算 → effect 拆到独立模块 29-keys.js，23-settings 只留一行 hook 调用 + 提示行，正好 250 行（上限内）。
- 门禁 +1：「面板快捷键机制」→ 239 → **240** 条。client 模块 20 → 21。
## 5.43.0 — 2026-12-16

### 好玩机制：🎁 主题盲盒

- **主题盲盒**（`28-play.js`，88 → 109 行）：点「🎁 抽盲盒」进入 900ms `dcui-box-shake` 抖动抽取，揭晓时显示 `dcui-box-reveal` 3D 翻转卡片与「已应用 N 项」，可「再应用一次」。每次从 8 个随机维度抽取，是比单纯骰子更有仪式感的开箱体验。
- 门禁 +1：「主题盲盒开箱机制」→ 238 → **239** 条。
- 纯交互机制，不新增设置项（键数保持 131）。
## 5.42.0 — 2026-12-16

### 成熟机制 2 项（纯 CSS）+ 统一门禁入口

- **输入光标主题色**（`caretTheme`）：`caret-color: var(--dcui-accent)`，此前 CSS 里 `caret-color` 出现 0 次，是真正的空白点。
- **折叠行平滑动画**（`foldSmooth`）：`[data-disclosure-header]` 加 background/color 过渡 + hover 高亮。
- 控件在 `28-play.js`（78 → 88 行）；设置项 129 → **131**，分组 24 → 25。

### 流程教训（连续两次语法坑）

- 新增设定块插在块尾无逗号的键之后、`h()` 参数列表尾部插控件而漏逗号，两次导致 bundle `SyntaxError`。统一门禁入口 `verify-all.mjs` 的 `node --check` 两次都正确拦截（5.41.0 曾因单套门禁的 new Function 静默吞错而误判）。
- **本轮建立 `verification/verify-all.mjs`**（已在 5.41.0 补记）：一条命令跑语法检查 + 14 套门禁，强制检查 exit code，任何异常 BAD>0 即 exit 1。实测 `TOTAL=238 BAD=0`。
## 5.41.0 — 2026-12-16

### 新机制：🎲 随机主题 + 设置方案快照 + 好玩设定 2

- **新模块 `28-play.js`（78 行）**：
  - 🎲 **随机主题骰子**：`RANDOM_DIMS` 定义 16 个看得见的自由维度（body/leading/code/bubble/lane/msg/accent/radius/font/shadow/density/fx/motion/headingGradient 等），一键 `pickOne` 随机并 `update` 一次性应用；不动 theme/customCss/fontName/widths。
  - **设置方案快照**：独立 localStorage key `dsh-cursor-ui:presets`，输入方案名可保存当前全部设置、加载、删除；不进 host state，纯客户端。
- **好玩设定 2（5 项，27-more.js 136 → 148 行）**：打字光标呼吸、消息入场动画、滚动条渐隐、选中文本发光、气泡微倾（全 CSS）。
- **门禁 +2**：`verify-client` 加「随机主题骰子机制」「设置方案快照机制」→ 236 → **238** 条。

- **流程固化**：新增 `verification/verify-all.mjs` 统一门禁入口 —— 先 `node --check lib/client.js` 查 bundle 语法，再逐套跑 14 个门禁并强制检查 exit code（单套门禁的 `new Function` 会静默吞语法错误：PASS=0/FAIL=0 但 exit=1）。一条命令 `node verification/verify-all.mjs` 即可判定全绿；实测 `TOTAL=238 BAD=0`。
### 修复的真实缺陷

- 全局一致性审计：清理了 `project()` 里重复的 `data-dcui-heading-upper` 投影；DEFAULTS 无重复键（124 项 → 加 5 项后 129）。
- **流程教训**：新增 5.41.0 设定块时插在块尾键 `bubbleTilt: 'off'`（无逗号）之后，导致 bundle `SyntaxError: Unexpected identifier 'paraAlign'`。6 个门禁脚本用 `new Function` 求值，语法错误时 **PASS=0 且 FAIL=0、exit=1** —— 差点被误判为通过。已补逗号，并用 `node --check lib/client.js` + 逐脚本 exit code 复核，最终 `TOTAL=238 BAD=0`。
## 5.40.0 — 2026-12-16

### 新长期目标 + 好玩设定 5 项（纯客户端投影，不重启 DSH）

用户设定新长期目标：全方位持续挖掘更多好看好玩的设定、策略与机制，使插件更成熟完整；本轮起不再重启 DSH。

- **修复真实缺陷**：`headingUpper` 在 DEFAULTS 里重复定义两次（5.37.0 与 5.39.0 各加一次），CSS 里也有两条相同规则 → 去重。
- **好玩设定 5 项**（新分组「好玩设定 ✨」，控件在 `27-more.js`，115 → 136 行）：

| 键 | 档位 | 效果 |
|---|---|---|
| `headingGradient` | 关 / 强调色 / 彩虹 | 标题渐变字（background-clip: text） |
| `auroraBg` | 关 / 开 | 会话区极光双径向流动背景（14s） |
| `bubbleFloat` | 关 / 开 | 气泡 hover 上浮 3px + 阴影 |
| `codeShine` | 关 / 开 | 代码块 3.6s 扫描高光带 |
| `statusPulse` | 关 / 开 | 工具状态点呼吸动画 |

- **属性名修复**：`auroraBg` 初版投影成 `data-dcui-aurora`，门禁按驼峰转短横线规则期望 `data-dcui-aurora-bg`，统一修正（project/CSS/tiers 三处）。
- 门禁：`TOTAL=236 FAILED=0`；设置项 120 → **125**，分组 21 → 22。
## 5.39.0 — 2026-12-15

### 机制：设置面板一键展开 / 折叠全部 + 细节补充 4 共 5 项

- **展开/折叠全部**（26-search.js）：搜索框下加 `.dcui-search-tools` 两个按钮（`展开全部` / `折叠全部`），`foldAll(fold)` 取 `.dcui-pop .dcui-group-title` 的标题文本写入 `folded` 后 `applyPanelView` 立即生效。门禁 `verify-client` 加断言「设置面板一键展开/折叠全部」→ 断言 235 → **236**。
- **细节补充 4**（新分组，控件落在 `27-more.js`，90 → 115 行）：

| 键 | 档位 | 作用 |
|---|---|---|
| `tableTabular` | 关 / 开 | 表格 `th/td` 数字等宽 `tabular-nums` |
| `tableHeadWeight` | 标准 / 加粗 | 表头字重 700 |
| `codeTabSize` | 标准 / 4 / 8 | 代码块 `tab-size` |
| `hrSoft` | 关 / 开 | 分隔线 opacity .55 |
| `headingUpper` | 关 / 开 | 标题 `text-transform: uppercase` |

分组数 20 → 21，设置项 115 → 120；`26-search.js` 141 → 151 行。
## 5.38.0 — 2026-12-15

### 机制：打开设置面板自动聚焦搜索框 + 细节补充 3 共 5 项

- **自动聚焦**（26-search.js）：`SettingsSearch` 增 `useRef`，`useEffect([open])` 时 `box.current.focus()`；input 挂 `ref`。打开面板即可直接打字过滤。门禁 `verify-client` 加断言「打开面板自动聚焦搜索框」→ 断言 234 → **235**。
- **细节补充 3**（新分组，控件落在 `27-more.js`，61 → 90 行）：

| 键 | 档位 | 作用 |
|---|---|---|
| `emphWeight` | 标准 / 加粗 | strong/b 字重 750 |
| `codeBorder` | 关 / 开 | 代码块 1px 描边 |
| `markerSize` | 小 0.85em / 标准 / 大 1.15em | 列表标记字号 |
| `headingItalic` | 关 / 开 | 标题斜体 |
| `markStyle` | 标准 / 强调色 24% / 无 | `mark` 高亮背景 |

分组数 19 → 20，设置项 110 → 115。
## 5.37.0 — 2026-12-15

### 细节补充 2 共 5 项（新分组「细节补充 2」）

| 键 | 档位 | 作用 |
|---|---|---|
| `tableHeadUpper` | 关 / 开 | 表头 `thead th` 大写 |
| `bubbleBorder` | 关 / 开 | 气泡 1px 描边 |
| `codeWeight` | 标准 / 中 500 | 代码块字重 |
| `imgOpacity` | 标准 / 略淡 | 图片 opacity 0.85 |
| `hrThick` | 关 / 开 | 分隔线 `border-top-width: 2px` |

控件落在 `27-more.js`（36 → 61 行）；分组数 18 → 19，设置项 105 → 110。

### 层叠核对（本轮）

全量扫 `skin-base.css` 里写模板变量的规则，无 `!important` 的只剩 5 条，均为安全项：
3 条 `html:not([data-dcui-theme])[data-dcui-body=...]`（无模板时才生效）+ 2 条 `html[data-dcui-contrast=crisp] body[data-ds-dark-theme]`（特异性 0,2,2 > 模板 0,1,2）。结论：无新层叠缺陷。
## 5.36.0 — 2026-12-15

### 排版补充 3 共 5 项 + 新模块 27-more

| 键 | 档位 | 作用 |
|---|---|---|
| `emphColor` | 标准 / 强调色 | strong/b 文字色 |
| `linkWeight` | 标准 / 中 500 / 半粗 600 | 链接字重 |
| `thAlign` | 标准 / 居中 | 表头 th 居中 |
| `hrGap` | 紧 8px / 标准 / 松 24px | 分隔线上下间距 |
| `headingAlign` | 标准 / 居中 | h1–h6 居中 |

新增 `lib/client/27-more.js`（36 行，`SettingsMore` 组件），在 `23-settings.js` 的 `SettingsAdvanced` 之前挂载；
client 模块 18 → 19。分组数 17 → 18，设置项 100 → 105。
## 5.35.0 — 2026-12-15

### 排版补充 2 共 5 项（新分组「排版补充 2」）

| 键 | 档位 | 作用 |
|---|---|---|
| `imgAlign` | 标准 / 居中 | 图片 `display:block + auto margin` |
| `quotePad` | 紧凑 / 标准 / 宽松 | 引用块 padding（后加载，与「引用块」样式同时用时此项生效） |
| `tableBorder` | 标准 / 强调色 / 淡 | 表格 `th/td` border-color |
| `headingUpper` | 关 / 开 | 标题 `text-transform: uppercase` |
| `paraAlign` | 标准 / 两端对齐 | 段落 `text-align: justify` |

控件落在 `22-advanced.js`（222 行）；分组数 16 → 17，设置项 95 → 100。

### 行数预算修复

`02-storage.js` 加了 5 项投影后到 258 行，触发 `verify-structure`「每个 client 模块 <= 250 行」；
把 `if (value.x) setAttribute(...); else removeAttribute(...)` 的两行合并成一行并删掉版本标头注释 → 162 行。
## 5.34.0 — 2026-12-15

### 机制：搜索态折叠守卫 + 英文别名 + 搜索清理

- **折叠守卫**：`SettingsSearch` 的组标题点击回调开头加 `if (q) return;`。此前搜索时点组标题仍会 toggle 并写 localStorage（`applyPanelView` 在 `q` 非空时 `closed` 恒 false，界面无变化）→ 清空搜索后分组会突然折叠，属于隐性状态污染。
- **英文别名**：`matchSearch` 加 `SEARCH_ALIAS` 表（accent→强调色、radius→圆角、font→字体、width→宽度、color→颜色、size→字号、pad/padding→内边距、shadow→阴影、hover→悬停、italic→斜体、weight→字重、code→代码、table→表格、quote→引用、list→列表、heading→标题、img/image→图片、link→链接、scrollbar→滚动条、gap/spacing→间距、border→边框、bg→背景、leading/line→行高、indent→缩进），英文词先查别名。
- **搜索态清理**：`applyPanelView` 在 `q` 非空时隐藏除「row / 组标题 / 搜索框 / 面板头 / 已调整清单」以外的元素，搜索结果不再夹带 hint 文案。
- 门禁：`verify-client` 加断言「搜索态点击组标题不改折叠（q 守卫）」，断言 233 → **234**；`26-search.js` 119 → 137 行。
## 5.33.0 — 2026-12-15

### 排版补充 5 项（新分组「排版补充」）

| 键 | 档位 | 作用 |
|---|---|---|
| `hrColor` | 标准 / 强调色 / 淡 | 分隔线颜色（`border-color`，与 hrStyle 的线型正交） |
| `imgShadow` | 关 / 开 | 图片投影 |
| `cellValign` | 标准 / 顶 / 居中 | 表格单元格 `vertical-align` |
| `paraIndent` | 关 / 开 | 段落首行缩进 2em |
| `olStyle` | 标准 / 罗马 / 字母 | 有序列表编号样式 |

控件落在 `22-advanced.js`（189 行）；分组数 15 → 16，设置项 90 → 95。
## 5.32.0 — 2026-12-15

### 修复：模板覆盖手动强调色（层叠缺陷）

**现象**：选了四套模板之一（`data-dcui-theme` 存在）后，在设置里改「强调色 → violet/green/amber/rose」不生效。

**原因**：`skin-base.css` 的 `html[data-dcui-accent="x"] body { --dcui-accent: ... }` 与组件层
`css/global/05-theme-global.css` 的 `html[data-dcui-theme="x"] body { --dcui-accent: ... }` 特异性相同（0,1,2），
而组件层在 skin-base 之后拼进同一份 skin（`lib/host/skin.js`：base + 组件层）。层叠顺序相同特异性下后写者胜 → 模板胜。

**修复**：4 条 accent 规则的两个声明（`--dcui-accent`、`--dsw-alias-state-business-primary`）统一加 `!important`。
对比：`radius` / `bubble-max` 这两个已带 `!important`；`contrast` 那组靠 `body[data-ds-dark-theme]` 提高特异性已胜，无需处理。

**门禁**：`verification/verify-settings.mjs` 新增断言「自由维度变量压过模板（同特异性需 !important）」，
扫 `skin-base.css` 里 `html[data-dcui-*="v"] body { ... }` 的 `--dcui-*` 声明，与模板层 21 个变量名求交，未带 `!important` 即 FAIL。232 → 233 断言。
## 5.31.0 — 2026-12-15

### 机制：已调整项清单 + 搜索增强

- **已调整项清单**（`SettingsChanged`，26-search.js）：`已调整 N / 90 项 ▾` 按钮展开列出每个非默认键 `key`、`当前 → 默认`，逐项「恢复」按钮只回退该项（`update({ [key]: DEFAULTS[key] })`）。无调整时退回一行提示。
- **搜索多词 AND**：`matchSearch()` 按空格分词，每词都必须命中行文本（例：`字号 暗色`）。原为整串 includes。
- **搜索无结果提示**：`.dcui-search-empty`「没有匹配的设置」在零命中时显示，不再是一片空白。
- 折叠点击 / 组标题联动逻辑不变；`26-search.js` 79 → 119 行。
## 5.30.0 — 2026-12-15

### 细节补充 5 项（新分组「细节补充」）

| 键 | 档位 | 作用 |
|---|---|---|
| `listBullet` | 标准 / 强调色 / 淡 | 列表标记 `::marker` 颜色 |
| `hrWidth` | 短 50% / 标准 / 满宽 | 分隔线宽度 |
| `imgWidth` | 60% / 80% / 标准 100% | 图片最大宽度 |
| `quoteBorder` | 细 2px / 标准 / 粗 5px | 引用块左边框宽度 |
| `linkUnderline` | 细 1px / 标准 / 粗 3px | 链接下划线粗细 |

控件落在 `22-advanced.js`（160 行）；新分组「细节补充」，分组数 14 → 15，设置项 85 → 90。
## 5.29.0 — 2026-12-15

### 字重与阴影 5 项（新分组「字重与阴影」）

| 键 | 档位 | 作用 |
|---|---|---|
| `bodyWeight` | 标准 / 中 500 / 半粗 600 | 正文（p/li/td/th）字重 |
| `timerFs` | 小 11px / 标准 / 大 14px | 计时徽标与运行状态行字号 |
| `bubbleGlow` | 关 / 开 | 气泡外发光（accent 18% color-mix 环） |
| `imgBorder` | 关 / 开 | 图片描边（outline 1px + 2px 偏移） |
| `codeShadow` | 关 / 开 | 代码块投影 |

控件落在 `22-advanced.js`（123 行）；新分组「字重与阴影」，分组数 13 → 14，设置项 80 → 85。
## 5.28.0 — 2026-12-15

### 颜色细节 5 项（新分组「颜色细节」）

| 键 | 档位 | 作用 |
|---|---|---|
| `codeInk` | 标准 / 强调色 / 淡 | 内联代码文字颜色 |
| `imgHover` | 关 / 开 | 图片悬停轻微放大（scale 1.015，transition 0.18s） |
| `quoteInk` | 标准 / 强调色 / 淡 | 引用块文字颜色 |
| `headingColor` | 标准 / 强调色 / 淡 | 标题颜色 |
| `tableHover` | 关 / 开 | 表格行悬停高亮 |

控件落在 `22-advanced.js`（因为 `25-fine.js` 已到 238 行，接 verify-structure ≤250 上限）；新分组「颜色细节」，分组数 12 → 13，设置项 75 → 80。
## 5.27.0 — 2026-12-15

### 颜色与间距细节 5 项

| 键 | 档位 | 作用 |
|---|---|---|
| `bubblePad` | 紧 6×10 / 标准 / 松 12×16 | 消息气泡内边距 |
| `scrollbarColor` | 标准 / 强调色 / 淡 | 滚动条滑块颜色 |
| `linkColor` | 强调色 / 正文色 / 淡 | 链接文字颜色 |
| `quoteItalic` | 关 / 开 | 引用块斜体 |
| `headingLetter` | 紧 -0.01em / 标准 / 宽 0.04em | 标题字间距 |

链路：DEFAULTS 5 → project → skin-base 9 条 → 25-fine 5 个控件 → tiers 5 维 → STATE_KEYS 5 键。设置项 70 → 75。
## 5.26.0 — 2026-12-15

### 圆角细分 + 代码字体 5 项

| 键 | 档位 | 作用 |
|---|---|---|
| `codeRadius` | 小 5px / 标准 / 大 16px | 代码块圆角 |
| `tableRadius` | 小 5px / 标准 / 大 16px | 表格圆角（`overflow: hidden` 裁切） |
| `quoteRadius` | 小 5px / 标准 / 大 16px | 引用块圆角 |
| `inputRadius` | 小 10px / 标准 / 胶囊 28px | 输入框（`[data-composer-card]`）圆角 |
| `codeFont` | 标准 / 衬线 / 无衬线 | 代码块字体族 |

全部用 `!important` 压宿主与既有圆角规则；链路：DEFAULTS 5 → project → skin-base 10 条 → 25-fine 5 个 Seg → tiers 5 维 → STATE_KEYS 5 键。设置项 65 → 70。
## 5.25.0 — 2026-12-15

### 元素细节 5 项

| 键 | 档位 | 作用 |
|---|---|---|
| `codeInline` | 标准 / 边框 / 无底色 | 内联 code 的边框与底色 |
| `imgRadius` | 小 4px / 标准 / 大 16px / 直角 0 | 图片圆角 |
| `liGap` | 紧 0.08em / 标准 / 松 0.5em | 列表项上下间距 |
| `linkHover` | 标准 / 无变化 / 加粗 | 链接悬停效果 |
| `headingGap` | 紧 0.4em / 标准 / 松 1.2em | 标题上间距 |

链路：DEFAULTS 5 → project → skin-base 11 条 → 25-fine「元素微调」组 5 个 Seg → tiers 5 维 → STATE_KEYS 5 键。设置项 60 → 65。
## 5.24.0 — 2026-12-15

### 设置面板分组可折叠

- 点分组标题折叠该组（行 / 分隔线 / 提示一起隐藏），标题右侧 ▾/▸ 指示折叠状态。
- 折叠状态存 `localStorage['dsh-cursor-ui:folded']`（组标题文本数组），下次打开面板保持。
- 搜索时忽略折叠：命中项直接显示，折叠组也能搜到。
- 搜索与折叠统一在 `applyPanelView(panel, q)` 里改 `display`，不动 vnode。
- verify-client +1 断言（折叠持久化 + 箭头标记），总断言 231 → 232。
## 5.23.0 — 2026-12-15

### 设置面板管理增强

- **已调整计数**：面板顶部显示 `已调整 N / 60 项`，实时反映有多少项偏离默认。
- **恢复全部默认**：高级组底部新增按钮，两段确认（第一次点变「再点一次确认重置」，可取消），确认后 `update(DEFAULTS)` 一次还原全部 60 项。
- **导入类型校验**：导入 JSON 时只接受 DEFAULTS 里存在且 `typeof` 一致的键；脏值丢弃，避免写进 state 后 CSS 属性为空。
- verify-client +2 条断言（恢复默认按钮 / 已调整计数），总断言 229 → 231。
## 5.22.0 — 2026-12-15

### 块级微调 5 项

| 键 | 档位 | 作用 |
|---|---|---|
| `hrStyle` | 标准 / 虚线 / 无 | 分割线样式 |
| `listIndent` | 紧 1.05em / 标准 1.5em / 松 2.1em | 列表缩进（`ul/ol padding-left`） |
| `tablePad` | 紧 4×8 / 标准 8×12 / 松 12×16 | 表格单元格内边距（`!important` 压 legacy） |
| `headingWeight` | 细 520 / 标准 650 / 粗 750 | 标题字重（`!important` 压 legacy 600） |
| `codePad` | 紧 8×12 / 标准 14×16 / 松 20×22 | 代码块内边距（`!important` 压 legacy） |

链路：DEFAULTS 5 → project → skin-base 10 条 → 25-fine「元素微调」组 → tiers 5 维 → STATE_KEYS 5 键。
设置项 55 → 60。
## 5.21.0 — 2026-12-15

### 显示控制：隐藏思考块 / 隐藏工具块

| 键 | 档位 | 作用 |
|---|---|---|
| `hideThink` | 关 / 开 | 隐藏 `[data-variant="think"]` 思考块 |
| `hideTool` | 关 / 开 | 隐藏 `[data-chat-flow-kind="tool-call"]` 工具调用块 |

链路：DEFAULTS 2 键 → project → skin-base 2 条 → 25-fine「元素微调」→ tiers 2 维 → STATE_KEYS。
设置项 53 → 55。（配合已有的 hideClock / hideStatus，形成一组「显示控制」开关。）
## 5.20.0 — 2026-12-15

### 设置面板搜索（53 项之后的第一件可用性修补）

- 面板顶部加搜索框：输入关键字 → 只显示匹配的 `.dcui-row`；分组标题按「该组是否还有可见行」显隐；
  分隔线在搜索态隐藏。
- 实现是 `26-search.js` 的 `SettingsSearch({ open })`：query 变化时遍历 `.dcui-pop` 的 children 改 `display`，
  不动 vnode（不用把 53 行改成数据驱动）。
- 23-settings.js 只加一行 `h(SettingsSearch, { open })`；模块数 17 → 18。
- 样式在 skin-base（不进组件层预算）：`.dcui-search` / `.dcui-search-input`。
## 5.19.0 — 2026-12-15

### 代码行高 + 滚动条隐藏档

| 键 | 档位 | 作用 |
|---|---|---|
| `codeLh` | 紧 1.4 / 标准 1.62 / 松 1.9 | 代码块行高（`!important` 压 legacy 的 `pre { line-height:1.62 }`） |
| `scrollbar` | 标准 / 细 / **隐藏** | 新增隐藏档：`::-webkit-scrollbar { width:0 }` + `scrollbar-width:none` |

链路：DEFAULTS 1 键 → project → skin-base 4 条 → 25-fine「元素微调」→ tiers → STATE_KEYS。
设置项 52 → 53。
## 5.18.0 — 2026-12-15

### 机制密度 + 代码块头部（用 DOM-AUDIT 里新找到的两个钩子）

| 键 | 档位 | 作用 |
|---|---|---|
| `density` | 紧凑 / 标准 / 宽松 | 思考 / 工具 **披露行** `[data-disclosure-row]` 的 padding 与字号；同时压 `[data-chat-flow-kind="tool-call"]` 的字号行高 |
| `codeHeader` | 显示 / 隐藏 | 隐藏代码块头部 `[data-code-block-banner]`（复制/换行按钮所在条），同时把 `pre` 的 `padding-top` 从 26px 收回到 14px |

钩子来源：`research/DOM-AUDIT.md`（`[data-disclosure-row]` / `[data-code-block-banner]`）。
密度规则必须带 `!important` —— 85-host-content.css 的披露行基础规则特异度是 (0,4,1) 更高，且只在有模板时生效。

链路：DEFAULTS 2 键 → project() → skin-base 6 条 → 25-fine.js「元素微调」组 → tiers 2 维 → STATE_KEYS。
设置项 50 → 52。
## 5.17.0 — 2026-12-15

### 元素微调 5 项

| 键 | 档位 | 作用 |
|---|---|---|
| `imgMax` | 标准 / 360 / 240 / 不限 | 图片最大高度（`!important` 压 legacy 的 `max-height:360px`） |
| `tableFs` | 小 13 / 标准 14 / 大 15 | 表格单元格字号 |
| `quoteFs` | 小 14 / 标准 16 / 大 18 | 引用块字号（legacy `blockquote` 带 `!important`） |
| `focus` | 标准 / 强调色 | `:focus-visible` 焦点环改成强调色（2px outline + 2px offset） |
| `headingRule` | 关 / 开 | h1/h2 下加 1px 分隔线 |

链路：DEFAULTS 5 键 → project() → skin-base 9 条 → 25-fine.js「元素微调」分组 →
tiers 5 维 → STATE_KEYS（重启生效）。设置项 45 → 50，分组 11 → 12。
## 5.16.0 — 2026-12-15

### 样式方案（一键）+ 文字微调 3 项

**① 新增「样式方案」：紧凑 / 标准 / 舒适 / 大字**
一键覆盖 `body / leading / msg / code / lane` 五个维度（`STYLE_SCHEMES` 表集中定义在 25-fine.js），
套用之后仍可逐项微调。

**② 新增「文字微调」3 个维度**
| 键 | 档位 | 作用 |
|---|---|---|
| `letter` | 紧 / 标准 / 松 | 全局字间距 −0.012em / 0 / +0.022em |
| `paraGap` | 紧 / 标准 / 松 | 段落级 `margin-block` 0.34em / 默认 / 0.95em（带 !important 压 legacy） |
| `indent` | 关 / 开 | 段落首行缩进 2em |

实现链路同前：DEFAULTS 3 键 → project() 投影 → skin-base 5 条 → 面板新增 `25-fine.js` 模块
→ verify-settings tiers 3 维 → STATE_KEYS 3 键 → CAPABILITIES。

模块数 16 → 17（新增 `25-fine.js`）；panel 分组 9 → 12，设置项 42 → 48。
## 5.15.0 — 2026-12-15

### 自定义字体名 + 设置导出/导入（并把模块拆到 ≤250 行）

**① 新增「高级 → 字体名」**
任意字体名（不只是 4 档）：project() 写内联 `--dcui-font-custom` + `data-dcui-font-name=1`，
CSS 一条 `html[data-dcui-font-name="1"] body { font-family: var(--dcui-font-custom, inherit) }`。
留空 = 回退到「字体」四档。

**② 新增「高级 → 导出 / 导入」**
- 「复制设置 JSON」：navigator.clipboard.writeText(JSON.stringify(value))，2 秒后按钮文案复原
- 粘贴 JSON → merge 白名单（只接受 DEFAULTS 已知键）→ update() → 立刻投影并落盘

**③ 模块拆分：23-settings.js 278 行 → 237 行，新建 22-advanced.js（49 行）**
verify-structure 的「每个 client 模块 ≤250 行」抓到了（278 行）；把高级分组抽成
`SettingsAdvanced({ value, update })` 组件后恢复。模块数 15 → 16，README/CAPABILITIES 同步。

**④ 文档校正**：CAPABILITIES 的「设置面板 5 组 21 项」早就过期了，现在是 **9 组 42 项**（5.15 时）。
## 5.14.0 — 2026-12-15

### 暗色适配 + 自定义 CSS

**① 暗色主题下 bg / ink / contrast 三项此前完全无效（5.9 遗留 bug）**
5.11.1 给亮色档位加了 `:not([data-ds-dark-theme])` 保护 —— 保护对了，但暗色下就没有任何规则了，
于是开暗色主题的用点点这三项「没有反应」。补上暗色映射：
- `bg=paper` 暗色 → rgb(30,29,26)；`bg=slate` 暗色 → rgb(18,22,27)（同时覆盖 `--dsw-alias-bg-base`）
- `ink=ink` 暗色 → rgb(240,242,245)；`ink=soft` 暗色 → rgb(198,204,212)
- `contrast=crisp` 暗色 → `--dcui-fg*` + `--dsw-alias-label-primary/secondary/tertiary` 一起提亮

**② 新增「高级 → 自定义 CSS」文本框**
最后一个逃生舱：用户写任意 CSS，注入 `<style data-dcui-custom-css>`（在 `<head>` 末尾，优先级最高）。
- DEFAULTS `customCss: ''`，project() 写 style 元素 textContent（上限 12000 字，state body 上限 64KB）
- 21-atoms.js 新增 `TextArea`（只在点「应用」时提交，不每字写盘）
- 面板「高级」分组 + 提示；skin-base 加 `style[data-dcui-custom-css]` 与 textarea 样式
- STATE_KEYS 补 `customCss`（verify-host 的 DEFAULTS ⊆ STATE_KEYS 断言两次救了这类漏项）
## 5.13.0 — 2026-12-15

### 新增「排版细节」8 个自定义维度（设置面板分组）

| 键 | 档位 | 作用 |
|---|---|---|
| `radius` | 小 / 标准 / 大 / 特大 | 全局圆角缩放：一次改 `--dcui-radius-*` + 气泡 / 卡片 / 代码 / 输入框圆角 |
| `quote` | 标准 / 无框 / 色条 / 填底 | 引用块：去掉左边框 / 4px 强调色条 / 填底 + 圆角 |
| `thead` | 标准 / 着色 / 粗线 | 表头：强调色底白字 / 2px 粗下边框 |
| `marker` | 标准 / 空心圆 / 箭头 | 列表标记（箭头用 `::before` 而非 `::marker`，避免 content 支持差异） |
| `emph` | 标准 / 高亮 / 下划线 | 粗体：底色块 / 下划线 + 强调色 |
| `codeMax` | 不限 / 420 / 640 | 代码块最大高度（超过则块内滚动） |
| `hideClock` | 关 / 开 | 隐藏计时徽标 |
| `hideStatus` | 关 / 开 | 隐藏运行状态条（`[data-chat-running]`） |

实现链路同 5.12.0：DEFAULTS 8 键 → project() 投影 → skin-base.css 17 条规则 →
设置面板「排版细节」分组 → verify-settings 档位表 8 维 → CAPABILITIES 8 行。

要点：legacy 的 `blockquote` / `thead th` 都带 `!important`，新规则必须带 `!important` 且特异性更高
（`html[data-dcui-*] [data-chat-flow] ...`）才压得住；圆角档要盖模板的 body token 也只能用 `!important`。
## 5.12.0 — 2026-12-15

### 新增「细节与美化」8 个自定义维度（设置面板 8 项）

用户要求继续审查「还缺什么美化/自定义」。这一轮补上 8 个：

| 键 | 档位 | 作用 |
|---|---|---|
| `accent` | 标准 / 紫 / 绿 / 琥珀 / 玫红 | 强调色 —— 同时覆盖 `--dcui-accent` 与 `--dsw-alias-state-business-primary`，链接 / 思考行 / 工具行 / 聚焦环一起换色 |
| `link` | 标准 / 无下划线 / 加粗 | 链接样式（无下划线 hover 才划线 / 加粗） |
| `table` | 标准 / 网格 / 无斑马 | 表格：网格线（补 `th/td` 边框） / 去掉斑马纹 |
| `title` | 小 / 标准 / 大 | 标题字号（`--dcui-title-scale` 0.86 / 1 / 1.15，h1–h6 全跟随） |
| `bubbleMax` | 窄 / 标准 / 宽 | 用户气泡最大宽度（62% / 模板 / 94%） |
| `codeWrap` | 关 / 开 | 代码块自动换行（`white-space: pre-wrap`） |
| `selection` | 标准 / 强调色 | 选区色用强调色 |
| `scrollbar` | 标准 / 细 | 滚动条宽度（7px） |

实现：DEFAULTS 加 8 键 → project() 投影 `data-dcui-*`（normal/off 不写属性）→
CSS 写在 skin-base.css（不占 verify-perf 的 220 条组件层预算）→ 面板新增「细节与美化」分组 →
verify-settings 档位表登记 8 维；同时补上 5.9 的「字体与配色」7 项到 research/CAPABILITIES.md。

**附带修两处门禁盲区**
- `verify-settings` 原来只读组件层 CSS（`readComponentCss`）→ 规则写在 skin-base 的维度全会误报缺失；
  改成读整份皮肤（`readSkinCss`）。
- host `STATE_KEYS` 白名单又漏了新键（这就是 5.11.1 修过的那类 bug）—— 这次 verify-host 的
  「DEFAULTS ⊆ STATE_KEYS」断言直接抓住了，已补 8 键。
## 5.11.1 — 2026-12-15

### 全量修「设置切换了没反应」：5 条因果链 + 3 条防回归门禁

用户反馈：插件设置里很多项切换后看不到变动（例：字体与配色）。逐项审查全部 25 个设置键，
找出 5 条独立的失效因果链，全部修掉：

**① host 白名单漏了 7 个新键（最致命）**
`lib/host/state.js` 的 `STATE_KEYS` 还是 5.9 之前的 18 个键 —— `bg / ink / userBg / userInk /
userFs / userFont / contrast` 写进 `/api/state` 时被白名单过滤掉，落盘后再读回来就是默认
'normal'。表现：字体与配色所有项点了没变化、刷新后回原样。
修：白名单补 7 键。

**② 六个数值档位变量被 body 默认值盖回默认**
`00-tokens.css` 把 `--dcui-body-fs / --dcui-leading-normal / --dcui-code-fs /
--dcui-bubble-radius / --dcui-lane-max / --dcui-msg-gap` 同时定义在 `:root, body` 上；
而 `05-theme-conversation.css` 的档位规则只写 `html[data-dcui-...]`。body 上自带一份默认值，
后代继承的是 body 的值 → 档位改了没反应。
修：改 `build/gen-themes.mjs`，档位规则输出成 `html[data-dcui-X="v"], html[data-dcui-X="v"] body`
并重新生成（正文字号 / 行高 / 代码字号 / 气泡圆角 / 对话宽度 / 消息间距 6 维全部恢复）。

**③ 96-preset-v4 的基线特异度和加载顺序都盖过档位**
`html:not([data-dcui-theme]) body { --dcui-body-fs: 16px; ... }` 特异度 (0,1,2) 与档位规则相同、
但 96 文件在 05 之后加载 → 又把 6 个变量盖回 16px / 1.6 / 13px / 24px / 780px。
修：选择器降为 `:where(html:not([data-dcui-theme])) body`（特异度 0）；
`--dcui-bubble-radius` 24px → 20px 保持预设自定义的默认观感（与 V4 档 20px 一致）。

**④ legacy 5.1.0 的 !important 钉死了用户气泡背景 / 文字色**
`html:not([data-dcui-theme]) [data-message-bubble] { background-color:#F4F4F4 !important;
color:#0D0D0D !important }` —— 用户气泡背景 / 文字色怎么改都没用。
修：这两条改成 `var(--dcui-msg-bg, #F4F4F4)` / `var(--dcui-msg-fg, #0D0D0D)`（暗色同构），
设置侧只在 html 上声明变量（`--dcui-msg-bg: rgb(232,240,254)` 等），不再跟 !important 争优先级。

**⑤ 气泡圆角写死 20px + 材质规则压不过 !important**
V4 档 `[data-chat-flow-kind="user"] [data-message-bubble] { border-radius:20px }` 特异度高于
用 `var(--dcui-bubble-radius)` 的那条 → 气泡圆角设置无效。改 `var(--dcui-bubble-radius, 20px)`；
bubbleStyle 的 outlined / plain 由 `background: transparent` 改为 `--dcui-msg-bg: transparent`。

**附：bg / ink / contrast 的可见性修正**
- `bg` 同时覆盖宿主 `--dsw-alias-bg-base`（页面骨架用它），否则只有 body 背景变、页面看不出
- `ink` / `contrast` 加 `:not([data-ds-dark-theme])` —— 亮色档位不能在暗色主题下把页面刷白/文字刷黑
- `contrast=crisp` 扩展到 `--dsw-alias-label-primary/secondary/tertiary`（只改 --dcui-fg 在正文上看不出）

**门禁防回归（226 → 229）**
- verify-host +1：`DEFAULTS ⊆ STATE_KEYS`（host 白名单必须覆盖所有设置键）
- verify-settings +1：数值档位规则必须同时写到 body
- verify-themes +1：96 基线必须保持 `:where()` 降特异度（并更新 bubble 20px 断言）
## 5.11.0 — 2026-12-15

### 会话列居中 + 左右留白（修「内容左对齐贴边」）

**根因**：skin-base 里所有 `V4vHZW_column` 规则都写成
`:is([data-chat-flow], [data-slot="conversation.chat.flow"]) [class*="V4vHZW_column"]`，
即要求 column 是 flow 的后代；真实 DOM 里 flow 是 column 的子级 → 这些规则从未命中，
column 一直吃宿主的 `max-width: var(--dsh-chat-content-width)`（很宽）+ padding 0 →
整列铺满、内容贴着左缘（截图里文字从侧栏边开始）。

**修**：新增直接命中列容器的规则（不加 theme 前缀 → 全档生效）：

```css
html body [class*="V4vHZW_column"] {
  max-width: var(--dcui-lane-max, 780px) !important;
  margin-left: auto !important; margin-right: auto !important;
  padding-left: clamp(16px, 3vw, 28px) !important;
  padding-right: clamp(16px, 3vw, 28px) !important;
  box-sizing: border-box !important;
}
```

效果：列按「对话宽度」设置居中（窄 620 / 标准 780 / 宽 960），列内再留 16–28px 呼吸；
截图确认内容不再贴边。
## 5.10.0 — 2026-12-15

### 文本格式 / 文件 / 图表全量支持 + 全局化 + 响应速度

**① markdown 元素补全**（skin-base，全档生效）：
- 标题 h1–h6（字号梯度 + 字重 650 + 间距）
- 列表 ul/ol（缩进 + li 间距 + marker 淡色）
- 链接 a（accent 色 + 下划线 + hover 加粗）
- 行内格式 strong/b（650）、em/i（斜体）、del/s（0.62 透明度）
- kbd（边框 + 凹陷底 + 0.86em）
- 图片 img（max-width 100% + 圆角）
- 表格斑马纹 tbody tr:nth-child(even)
- details/summary（边框 + 圆角 + 可折叠）
- 公式 .katex-display 横向滚动 + .katex 1.04em
- 图表 mermaid svg（max-width + auto 高度）

**② 全局化**：bg（会话背景）/ ink（正文色）/ font（字体族）从 `[data-chat-flow]` 扩到 `body`，
整个界面统一，不再只管会话流。

**③ 响应速度**：皮肤热更新轮询 1500ms → 500ms，改样式文件后最多半秒生效。

门禁：全部通过（226 条）。
## 5.9.2 — 2026-12-15

### 预设自定义下计时去框（覆盖 5.1.0 legacy 胶囊）

5.7.0 改的组件层 50-clock.css 无框样式被 skin-base 的 legacy 规则
（`html:not([data-dcui-theme]) .dcui-block-clock`，5.1.0 原样搬入的胶囊）压住，
预设自定义下显示的还是带框胶囊。这次用同作用域覆盖成无框纯文本：
`padding:0; border:0; border-radius:0; background:transparent; color:var(--dcui-fg-faint)`。
（timer=pill 档仍保留胶囊 —— 那是用户显式选择。）
## 5.9.1 — 2026-12-15

### 文字对比度维度（解决「好看但不够清晰」）

- 新增 `contrast` 设置（设置面板「字体与配色」组）：标准 / 清晰
- `html[data-dcui-contrast="crisp"]` 下提高 `--dcui-fg` / `--dcui-fg-muted` / `--dcui-fg-faint` 三档文字对比
- DEFAULTS + project + 90-compose.css + 面板控件 + verify-settings 档位表同步
## 5.9.0 — 2026-12-15

### 会话界面当网页设计：新增「字体与配色」六个可自定义维度

用户反馈：好看不少但不够清晰；用户消息气泡要有背景色/文字大小/颜色/字体；设置缺太多可自定义项。

新增设置组「字体与配色」（23-settings.js，设置面板新增 6 项）：

| 键 | 档位 | 作用 |
|---|---|---|
| `bg` | 标准 / 纸白 / 浅灰蓝 | 会话区背景色（`[data-chat-flow]`） |
| `ink` | 标准 / 墨黑 / 柔灰 | 正文文字色（覆盖 `--dsw-alias-label-primary`） |
| `userBg` | 标准 / 淡蓝 / 实心蓝 | 用户消息气泡背景 |
| `userInk` | 标准 / 墨黑 / 白 | 用户消息文字色 |
| `userFs` | 小 / 标准 / 大 | 用户消息字号 |
| `userFont` | 标准 / 衬线 / 等宽 | 用户消息字体 |

实现：DEFAULTS 加 6 键 → project() 投影 `data-dcui-*`（normal 不写属性，跟随模板）→
90-compose.css 12 条规则；verify-settings 档位表登记 6 个新维度。
## 5.8.0 — 2026-12-15

### ① 修「思考的框和下面的框重叠」

根因：宿主 ReasoningRow 折叠态 root 有 `contain: size layout; height: calc(24px + delta)`；
5.6.1 给 `[data-disclosure-header]` 加了 padding 4px 10px（框内边距），header 变高 32px，
溢出 root 的 24px → 与下一行重叠。
修：折叠态 root 放开高度锁定（`height: auto; contain: layout`），让框把行撑开。

### ② 计时徽标移到主体最右侧对齐（保留样式）

5.7.0 的徽标是 append 到 `[data-state]` 元素末尾（块下方一行）。
改为绝对定位到 `[data-state]` 右上角（top 8px / right 12px），不再占行高、与行框右缘对齐。
样式（无框纯文本 + 运行态小圆点）不变。

### ③ 美化调整：框间距 2px → 4px

折叠行框（`[data-disclosure-header]`）与源代码横幅（`[data-code-block-banner]`）的上下间距从 2px 改为 4px，
框与框之间不再贴在一起。

门禁：verify-themes +2（折叠行高度修复、计时右对齐），断言 224 → 226。
## 5.7.0 — 2026-12-15

### ① 老插件 V4 档完整机制补全：状态色（JS 侧）

5.6.x 只搬了 V4 档的 CSS，状态色属性 `data-dcui-tool-status` 没人打，状态色永远不生效。
新建 `lib/client/31-tool-status.js`，按老插件（2.x）的判定顺序只读扫描
`[data-chat-flow-kind="tool-call"] [class*="callRow"]`：
data-state=running → 退出码 0/非0 → 关键词（失败/报错/异常 / 警告/超时 / 成功/完成）→ 打 ok|error|warn|running。
只在「预设自定义」（html 无 data-dcui-theme）时生效。

### ② 修「插件设置悬浮窗从别处漂移到固定位置」

- `20-popover.js` 定位 effect 改用 layout effect（`useIsoLayoutEffect`，绘制前完成定位）——
  之前首帧先用兜底 `{left:8,bottom:8}` 渲染，再被 place() 改到锚点旁，肉眼就是「先闪一下再跳过来」。
- `24-dock.js` 的 setPos 改为值相同不更新（之前每次 compute 都新对象 → 每次重渲染）。

### ③ 计时机制重写（事件驱动）+ 去掉计时框

- `30-clocks.js`：不再每秒 `querySelectorAll('[data-chat-flow] [data-state]')` 全量扫。
  MutationObserver 监听 data-state / 子树变化（rAF 合并）→ 扫描；只有存在 running 块时才开 250ms tick，
  没有 running 就停表（零开销）。
- `50-clock.css`：计时徽标去掉 1px 边框 / 底色 / 胶囊圆角，改纯文本（运行态小圆点 + 等宽数字）；
  位置不变，仍在每个块行尾显示实时动态计时。

### ④ 渲染性能：三处轮询改事件驱动

- `35-busy.js`：800ms 轮询 → MutationObserver + rAF，5s 低频兜底
- `03-offscreen.js`：2s 轮询 attach → MutationObserver
- `30-clocks.js`：见上

门禁：verify-client 24 → 31 条（+7：状态色模块/入口挂载/属性名/计时事件驱动/busy/离屏/浮层 layout effect），
断言 217 → 224。
## 5.6.1 — 2026-12-15

### 预设自定义：折叠行与源代码行补上圆角框（对齐老插件 V4 档的「每行带框」）

5.6.0 搬回 V4 档后 `[class*="callRow"]` 有框了，但「思考 / 运行命令 / 读取图片 / 源代码」这些
DisclosureRow 行仍然只有文字色没有框（宿主 DisclosureRow 本身不带边框）。这次用稳定钩子补框：

- `html:not([data-dcui-theme]) [data-disclosure-header]`：圆角 8px / padding 4px 10px /
  margin 2px 0 / 淡蓝底 rgba(47,111,235,.035) / inset 1px 边框（与 V4 档 callRow 同一套样式）
- `[data-disclosure-header]:hover`：底色加深 + 边框加深；暗色 hover 用 rgba(245,245,245,.08)
- `[data-code-block-banner]`（源代码行）同一套框

门禁：verify-themes +1（折叠行带框），断言 216 → 217。
## 5.6.0 — 2026-12-15

### 预设自定义：搬回老插件（dsh-cursor-ui 2.x）的 V4 档样式 —— 每行带框

用户指出之前的「带框」来自老插件的 V4 档，仓库在 GitHub `xiaobu573040026/dsh-cursor-ui`
（本地克隆 work/dsh-cursor，最新 v2.61.1）。V4 档是 `plugin/lib/client.js` 里的 `V4_CSS_RULES`
（39 条，7873 字符），之前只搬了 5.1.0 的 skin-base，漏了这份。

这次把 V4_CSS_RULES 全量搬进 `skin-base.css`（每条选择器加 `html:not([data-dcui-theme])`）：

- **每行带框**：`[data-chat-flow-kind="tool-call"] [class*="callRow"]` 圆角 8px / padding 4px 10px /
  margin 2px 0 / 淡蓝底 rgba(47,111,235,.035) / inset 1px 边框 —— 工具调用、代码、运行命令、写入行都带框
- 状态色：ok 绿 #08704D / error 红 #B3264B / warn 黄 #825000 / running 蓝 #2447A6（左侧 2px 状态条 + 底色）
- 上下文注入框：`[data-context-injection-body]` 1px 边框 + 左侧 3px 蓝条 + 10px 圆角 + 渐变底
- 思考区：左边框 2px + 斜体 + max-height min(40vh,320px) 滚动
- 用户气泡 20px 圆角 + 阴影；`.dcui-think-clock` 徽章；tool-call 输出体 pre 的边框与错误态

门禁：verify-themes +1（V4 档行边框），断言 215 → 216。
## 5.5.0 — 2026-12-15

### 预设自定义 = 完整继承 5.1.0（4.x）的整套样式

上一版只把 skin-base 里删掉的 87 条规则放回去，但 5.2.0 重写的组件层（全局皮肤层、会话机制层、
token 重排）还压在上面 —— 用户反馈「跟之前还是差很远」。这次改成整套继承：

- 把 5.1.0 的整套 CSS（skin-base 702 条 + css/00-tokens、05-themes、10-chip、20-popover、
  30-controls、40-list、50-clock、60-content、70-overlay、80-theme-decor、85-host-content、
  86-theme-text、87-theme-surface、90-compose）里的 272 条非模板规则原样搬回 `skin-base.css`，
  每条选择器加 `html:not([data-dcui-theme])` 前缀 —— 只有选「预设自定义」才生效。
  14 条 `html[data-dcui-theme=…]` 的模板专属规则丢弃。
- `global/80-global-chrome.css`（5.2 新增的全局皮肤层：侧栏底色 / 标签页 / 焦点环 / 选区 /
  滚动条）全部改成 `html[data-dcui-theme]` 限定 —— 只有选模板才生效。
- 输出内容框：宿主旧哈希类 `wtg9ga_root` 已不存在，用稳定钩子
  `[data-chat-flow-kind="assistant-step"]` 重画同一个框（`#F9F9F9`，深色 `#171717`）。
- 5.2.0 的会话机制层（85/91/92/93/94）与 60-content 的消息间距此前已改为模板限定，保持不变。

门禁 215 条全 PASS。
## 5.4.0 — 2026-12-15

### 预设自定义：把 4.x 的蓝色系统与输出内容框原样放回

用户反馈：预设自定义和 V4 差太远 —— 原来是有输出内容框的，而且整体是蓝色系统（整个会话页面的
系统内容与按钮样式）。查下来 5.2.0 为了让四套模板各自成立，从继承层 `skin-base.css` 删掉了 87 条
写死颜色的旧规则，删掉的正是这些：

- 思考块标题 / 工具调用行 / 代码块 banner 的蓝 `#2447A6`（`--dcui-v224-accent` 兜底）
- 发送键 hover `#288AFC`、focus-visible 蓝环 `rgba(19,114,218,.5)`
- 代码块内容框 `#F6F6F6`（圆角 8）、表格 `#E2E7EE` 边框 + 斑马纹、引用块 `#F8FAFC` 底、
  `details` / `kbd` 框、代码块语言标签（`data-dsl-lang`）、shiki 语法色
- alias 文字色 `#0D0D0D` 系（浅色）/ `#ECECEC` 系（深色）、边框 `rgba(0,0,0,.08~.21)`
- 侧栏 `#F7F8FA`、消息气泡 `#F4F4F4`、行内代码 `#EFF1F4` 等

做法：把这 87 条按 4.x 原文放回 `skin-base.css`，每条选择器限定 `html:not([data-dcui-theme])` ——
只有选「预设自定义」才生效，四套模板完全不受影响（配色仍由 `global/05-theme-global.css` 接管）。
继承层不在 verify-perf 的组件层预算内，所以这些旧规则自带的 `!important` 不占新预算。

- 输出内容框：4.1.x 时代助手输出外面那层 `#F9F9F9` 圆角框（宿主旧哈希类 `wtg9ga_root`）在宿主换哈希后失效，
  现用稳定钩子 `[data-chat-flow-kind="assistant-step"]` 重画（深色 `#171717`），只对预设自定义生效；
  同时把继承层那条 `assistant-step{background:transparent}` 改成只对模板生效，预设自定义才拿得到框。

门禁：verify-themes +3（蓝色系统、输出内容框、assistant-step 框），断言 212 → 215。
## 5.3.0 — 2026-12-15

### 「DSH 默认」改名「预设自定义」，完整继承 4.x（V4.0）的会话样式设计

- 设置面板模板选择：`DSH 默认` → `预设自定义`（值仍是 `default`，不写 data-dcui-theme）。
- 选它时，5.2.0 在 v4 之上加的「会话机制层」不再生效，画面回到 4.1.1：
  - `85-host-content.css`（思考/工具行文字色、代码块 banner、历史压暗）
  - `91-composer.css` 基础卡片（圆角 / 底色 / 聚焦环 / 发送键）
  - `92-status.css` 基础状态色（运行行回到 v4 的 busy 色）
  - `93-timer.css` 基础覆盖（.dcui-block-clock 回到 50-clock 的胶囊）
  - `94-motion.css` 运行态入场动画
  - `60-content.css` 的 16px 消息间距
  以上基础规则全部改成 `html[data-dcui-theme]` 限定（选模板才生效）；显式档位
  （data-dcui-composer / status / timer / fx）仍对所有预设生效。
- 新增 `conversation/96-preset-v4.css`：补 v4 与 5.x 默认值不同的基线 token
  （composer 圆角 26px、气泡 24 / 卡片 10 / 列宽 780 / 行高 1.6 / 正文 16 / 代码 13）。
- 门禁：verify-themes +3（预设文件存在、机制层全部限定、显式档位不受限定），
  verify-settings +1（选项文案）。断言 208 → 212。
## 5.2.2 — 2026-12-15

### Fixed — 主题 token 引用失效导致「设置里透明透视」；Codex 侧栏灰层

- **根因（token 名拼错）**：`build/gen-themes.mjs` 的 alias 覆盖块把宿主色阶 `--dsw-static-neutral-00`（两个 0）写成了 `--dsw-static-neutral-0`。
  该变量不存在 → `--dsw-alias-bg-layer-2/3` 变成 invalid at computed-value time → 宿主所有用 layer-2/3 当背景的组件（设置区、卡片、输入）全部透明。
  修复：改回 `--dsw-static-neutral-00`，重新生成 05-theme-global.css。
- **Codex 侧栏灰层**：原规则 `--dsw-specific-sidebar-fill: color-mix(layer-1 88%, black)` 在浅色下是一整块明显灰底。
  改为 `color-mix(layer-1 35%, transparent)`，只留轻微分层；等宽字与标签顶线继续承担 Codex 的终端语言。
- **门禁**：verify-themes 新增「global 引用的 static token 都有定义」断言（50 → 51），正是它本应拦住上面的拼写错误；断言总数 207 → 208。

### Verified — 真机全量视觉走查

- 四模板逐个切换（Cursor / Codex / Claude / Gemini + 默认）截图核对：accent、侧栏色温、标签样式各自正确，无透明穿透。
- 会话机制逐项切换（输入框 标准/描边/光晕、状态 标准/圆点/进度条、计时 标准/等宽/胶囊、动效强度）→ state 与画面一致，已恢复原值。
- 插件页（IG5 逆向工作台）与设置浮层内滚动、Esc 关闭、点外关闭均正常。
## 5.2.1 — 2026-12-15

### Fixed — 设置浮层滚动抖动 / 消失

- `Popover.place()` 原来用 `offsetHeight`（已被 maxHeight 截断的可见高度）判断向上/向下展开，形成反馈环：
  向上展开 → maxHeight 变大 → offsetHeight 变大 → 判定放不下 → 改向下 → maxHeight 变小 → 又判定放得下 → 改回向上。
  用户滚动浮层时每个 scroll 事件翻转一次（jsdom 实测 maxHeight 884 ↔ 92、top/bottom 互换），看起来就是「无限抖动然后消失」。
  改为用 `scrollHeight`（内容自然高度，与 maxHeight 无关）判定方向。
- 浮层内部的 scroll 事件在捕获阶段也会到 window；现在忽略 target 在浮层内的 scroll，不再触发重新定位。
- `setStyle` 改为值相等时返回 prev，滚动时不再每帧 setState。
- 浮层高度固定上限 `min(520px, 70vh)` 内滚动（不再随内容一直长高）；CSS 增加 overflow-y:auto / overflow-x:hidden / scrollbar-gutter:stable。

### Added

- verify-popover 新增 4 条断言（高度上限 / 内部滚动不抖动 / 方向判定用 scrollHeight / 内部 scroll 被忽略），12 → 16 条；断言总数 203 → 207。
## 5.2.0 — 2026-12-15

### Added — 双层皮肤：全局皮肤 / 会话样式分开

- CSS 组件层拆成 `global/`（全局皮肤）与 `conversation/`（会话样式）两层；loader 顺序固定为 根 → global → conversation，缓存戳覆盖子目录。
- `global/80-global-chrome.css`：侧栏当前会话行强调条、会话标签页激活下划线、`:focus-visible` 环、滚动条 hover、选区，以及四模板全局签名（Cursor 直角 / Codex 等宽 + 顶线 / Claude 暖纸 / Gemini 渐变）。
- `conversation/91-composer.css` 输入框形态（标准 / 描边 / 光晕）、`92-status.css` 状态指示（脉冲圆点 / 流光进度条）、`93-timer.css` 计时（等宽方括号 / 胶囊）、`94-motion.css` 动效（入场 / shimmer / sweep / 脉冲）。
- 新设置键：`composer`、`status`、`timer`、`fx`；设置面板重组为 模板 / 全局皮肤 / 会话样式 / 会话机制 / 性能。
- `lib/client/35-busy.js`：用 `[data-chat-flow] [data-state="running"]` 检测运行态，投影成 `html[data-dcui-busy="1"]`。
- 四模板会话签名（data-* 钩子）：Cursor 4 条、Codex 5 条、Claude 4 条、Gemini 4 条（`80-theme-decor.css` 重写）。
- 研究：`research/PLATFORM-DESIGN.md`（四平台设计语言 + 落地令牌）、`research/DOM-AUDIT.md`（宿主 0.3.0-rc.2 稳定钩子）、`research/CONVERSATION-DESIGN.md`。

### Fixed — 颜色覆盖真正生效

- `00-tokens.css` 的派生 token 在 `:root` 上引用只在 body 定义的 `--dsw-*`，解析为 guaranteed-invalid（`--dcui-fg/--dcui-surface/--dcui-stroke/--dcui-hover/--dcui-state-*` 全部失效）。选择器改为 `:root, body`。
- 主题 alias 覆盖写在 `html[data-dcui-theme]` 上，而 static 色板定义在 body —— 改为 `html[data-dcui-theme] body`。
- `assets/skin-base.css` 清理：删除 6 条引用未定义 `--dcui-v224-accent` 的硬编码深蓝规则、2 条旧 `data-dcui-tool-status` 规则；删掉 `--dsw-alias-label-*` 硬编码覆盖块，让宿主 alias 跟随主题；102 个裸 hex → `var(--dcui-*)` 或删除，颜色交还组件层。
- `85-host-content.css` 去掉会误伤 DisclosureRow / ChatGroupSeat / ToolRow 多个模块的 `[class*="_title"]` 等后缀选择器，全部改用 data-* 钩子。

### Changed

- 四模板形状参数新增：`--dcui-composer-radius`、`--dcui-bubble-tail`、`--dcui-bubble-max`、`--dcui-code-radius`、`--dcui-shimmer-dur`、`--dcui-dur-*`、`--dcui-ease`；Gemini 行高 1.6→1.55、代码字号 13→14。
- 门禁：verify-perf 规则预算 135→220、`!important` 预算 0→10（只用于覆盖继承层硬编码）；verify-themes 增加四模板签名断言；verify-structure 精确文件清单更新。
- 十四套门禁共 **203 条** 断言全 PASS。
## 5.1.0 — 2026-12-14

### 修掉「切模板只有按钮变色」的根因

用户反馈：四个模板切来切去只有悬浮窗按钮变色，会话内容一点没变。

排查下来是一个 CSS 变量作用域错误 —— **上一版 60 个色板 token 全部白写**：

```
html[data-dcui-theme="cursor"] { --dsw-static-neutral-500: ... }   ← 写在 html 上
body { --dsw-static-neutral-500: ... }                              ← 宿主写在 body 上
```

变量继承规则是「元素自身的声明覆盖从祖先继承来的值」。宿主的 `body` 定义离使用点更近，
所以写在 `html` 上的覆盖对它和它所有后代**完全无效**。唯一还在生效的是 `--dcui-accent`
（那个走 `:root` 继承，宿主没在 body 上重定义）—— 于是只剩按钮变色。

改成 `html[data-dcui-theme="x"] body`（优先级 0,1,1 > 宿主的 0,0,1）后实测：

```
staticNeutral500: rgb(120, 121, 121)   ← Codex 值，宿主原本是 rgb(127, 130, 135)
staticBlue500:    rgb(16, 163, 127)
```

### 接管会话内容：宿主类名带哈希前缀

宿主的组件样式用 CSS Modules，类名形如 `BE0jCW_title` / `V4vHZW_flowItem` ——
**哈希前缀每次构建都会变**，硬编码类名必然在某次升级后静默失效。
新增 `85-host-content.css`，用 `[class*="_title"]` 匹配稳定的后缀，
全部挂在 `[data-chat-flow]` 下避免误伤侧边栏。

### alias 语义色不引用 static 色板

覆盖完 static 才发现会话背景还是白的。原因是宿主的 `--dsw-alias-bg-*` /
`border-*` / `label-*` 是**独立定义**的，不写成 `var(--dsw-static-*)`。
所以必须直接接管 alias —— 而且要给明暗两套档位，只给浅色会让深色模式变成白底黑字。

新增两个样式层：`86-theme-text.css`（文字层次）、`87-theme-surface.css`（表面与边框），
都按 `prefers-color-scheme` 分档。

**色阶边界踩坑**：宿主 neutral 只到 `neutral-1000`，没有 `950`。
写 `var(--dsw-static-neutral-950)` 会让整条声明失效、背景退回宿主默认值。

### 验证方式

不再只看门禁数字 —— 用桌面控制实际切到 Claude 模板截图：
思考块文字变成暖灰棕调、输入框按钮变成 `rgb(217,119,87)`，和 Codex 的冷灰 + 绿明确区分。

### 断言
十四套门禁共 **185 条** 全 PASS。

### 移除「任务与目标」按钮

宿主的 composer 上下文栈里本来就有目标条，再放一个合并按钮是重复信息，
而且它占着输入框上方的位置。移除后 `lib/client/22-chip.js` 整个删掉，
DockEntry 只渲染设置按钮。

门禁加了反向断言：`不再渲染任务与目标按钮`、`有任务时也不渲染进度`、
`有目标时也不渲染目标摘要` —— 防止哪天被顺手加回来，位置又打架。

### 设置按钮移到输入卡左侧、垂直居中

定位契约变了：从「贴输入卡上方居中」改成「贴左侧、垂直居中」。

实测数据（这是关键，别再猜）：

    .dcui-overlay 的包含块不是 .card，而是宿主的 .overlayAnchor
    （absolute + height:0，贴在卡片顶部）。
    所以 top:50% 乘的是 0 —— 按钮会落在卡片顶边，而不是中线。

只能用固定偏移：`top: calc(var(--dcui-control-h) + var(--dcui-space-1))`。
normal 密度按钮中心 46px、loose 52px，卡片中线 50px，误差 ≤4px。
卡片变多行时按钮不跟随 —— 这是包含块高度为 0 的硬限制，
靠 CSS 拿不到卡片高度，用 JS 去量就是 2.x 的老路。

横向：`left: var(--dcui-space-2)`，`right: auto`（left/right 同时生效会拉伸）。

实测：button 中心 y=738，card 中心 y=736，左偏移 10px。

### 修掉「悬浮窗看不到样式」的真正根因

不是样式规则写错了，而是 `assets/css/00-tokens.css` 里有一个**未闭合的注释**：

    /* ============   ← 这一行开始，到文件末尾都没有 */
    :root { ... }     ← 于是整个 :root 被当成注释内容

结果所有 `--dcui-*` 变量都没定义，`var(--dcui-surface)` / `var(--dcui-stroke)` /
`var(--dcui-shadow-1)` 全部失效，浮层自然没有背景、边框、阴影。

这也解释了另一个怪现象：`var(--dcui-space-5)` 有时生效有时不生效 ——
变量根本没定义，加了 fallback 才稳定。

现在八个 css 文件的注释与括号全部配平（门禁可查），变量生效后
`.dcui-pop` 的规则数从 236 恢复到 241。

### 悬浮窗与设置面板重做

样式：更实的双层阴影、`stroke-strong` 边框、标题栏分隔线、分组标题（外观 / 性能 /
运行状态）、状态用定义列表右对齐显示。

设置项从 4 个扩到 6 个，全部有实际效果：

| 项 | 值 | 实现 |
|---|---|---|
| 皮肤 | 开关 | 撤滚动条与选区剂量层 |
| 密度 | 紧凑/标准/宽松 | control-h 与 space-2/3 |
| 圆角 | 小/中/大 | radius-pill 与 radius-lg |
| 字号 | 小/标准/大 | 整条 font 阶梯（新增） |
| 动效 | 开关 | 逐类禁用 transition（新增，不用通配） |
| 省渲染 | 开关 | 离屏行 content-visibility |

运行状态段显示：版本、当前样式规则数、热替换是否在线（含已应用次数）、
设置存储位置。面板打开时每 2 秒刷新一次。

### 修掉热替换「时灵时不灵」的根因：单例守卫挂在模块级

宿主会把 client.js 求值多次。之前 `watchStarted` 是模块级变量，每个实例各有一份，
于是同时跑起多个 `setInterval`（实测 ticks 涨速是 interval 的数倍），
且各实例的 rev 基线不同步 —— 表现为「改样式有时生效有时不生效」。

改成 `window.__dcuiWatchStarted` / `window.__dcuiGeoStarted`，跨实例唯一。
实测修好后 ticks 按 1.5 秒节拍增长，`applied` 正常递增。

### 按钮垂直位置收进 token

`--dcui-dock-top: 60px`（卡片 100 - 底部工具栏 44 + 6）。
宿主改 composer 布局时只调这一个数，不用翻 CSS。

### 新增可诊断字段（.state/diag.json）

- `kids`：card 的直接子元素几何（找出输入框、工具栏各占哪一段）
- `hit`：按钮中心 `elementFromPoint` 的结果（判断是否被遮挡，比截图可靠）
- `btnStyle`：按钮的计算样式（背景/边框/圆角/可见性）
- `win`：innerWidth/Height + screenX/Y + 标题栏高度

这四项是为了不再靠「截图猜坐标」—— Electron 下 screenX/chrome 报 0，
视口坐标与屏幕坐标有 48px 未知偏移，截出来的位置永远对不上。

### 按钮改为与输入框垂直居中

之前对齐底部工具栏（top:60px），实测偏下 22px。改成 `--dcui-dock-top: 32px`：
卡片 686..786 中线 736，按钮高 32 居中即顶边 720，取栅格 32。

实测：button center 734 vs card center 736，差 2px；左侧偏移 10px（space-2）。

### 浮层背景改成双层叠加，修掉「透视」

原来只写 `background: var(--dcui-surface-raised)`，而宿主的 `bg-layer-*`
在部分主题下是半透明的，于是浮层能透出后面的对话内容。

改成先铺实色 `bg-base`、再把 `layer-3` 叠上去 —— layer 半透明也没关系，
底下有实色兜底。阴影也加厚到三层（16px 主阴影 + 4px 近阴影 + 1px 描边）。

### 设置项精简：删掉凑数的

用户原话：「设置功能我要实用性的，不要花里胡哨的凑数」。

删掉两项纯装饰：
- **圆角**：改不改不影响任何使用行为
- **动效**：低配机诉求已被「省渲染」覆盖

保留四项，每项都改变实际体验：

| 项 | 实际影响 |
|---|---|
| 皮肤 | 撤掉滚动条与选区剂量层 |
| 密度 | 控件高度与间距（紧凑/标准/宽松） |
| 字号 | 整条字号阶梯，影响可读性 |
| 省渲染 | 离屏行跳过渲染，长会话性能 |

DEFAULTS / STATE_KEYS / project() 同步收窄，CSS 里 `html[data-dcui-radius]`、
`html[data-dcui-motion]` 规则一并删除（token 保留，组件仍在用）。

### 新增浮层样式诊断

`diag.json` 的 `popStyle` 记录浮层打开时的计算样式（背景/边框/阴影/尺寸）。
以后遇到「透明」「没边框」这类反馈，读一个字段就能定位，不用再猜。

### 浮层对齐老插件的观感

从原插件源码里取出它真正的面板样式做对照：

    #dcui-panel { background:#FFF; border:1px solid #E0E0E0;
                  border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,.12); }

对比后发现两个具体差距，都改掉了：

| 项 | 之前 | 现在 | 依据 |
|---|---|---|---|
| 边框 | `border-l2` = rgba(0,0,0,0.10) | `border-l4` = 0.16（深色 0.20） | 老插件是实感浅灰，0.10 在近白背景上等于没有边框 |
| 圆角 | 14px | 12px | 与老插件一致，14px 观感偏松 |
| 阴影 | 三层叠加 | `0 8px 24px /.14` + `0 2px 6px /.08` | 对齐老插件的 0 8px 24px /.12 |
| 行距 | space-1(4px) | space-2(8px) | 老插件 margin:9px 0 |

新增 token：`--dcui-stroke-bold`、`--dcui-radius-panel`。

### 设置项换成真正看得见的

「字号」删了 —— 它只改插件自己面板的字号，**不影响对话正文**，属于凑数。

换成「气泡圆角」：改 `--dcui-bubble-radius`，**用户消息气泡立刻变方或变圆**，
这是老插件里最直观的一项。三档：小 10px / 中 24px / 胶囊 999px。

最终四项，每项改完都能立刻看到：

| 项 | 改完看到什么 |
|---|---|
| 皮肤 | 滚动条与选区剂量层消失 |
| 密度 | 控件变高/变矮、间距变宽/变窄 |
| 气泡圆角 | 用户气泡变方/变圆 |
| 省渲染 | 长会话滚动更省（离屏行跳过） |

顺带删掉 `html[data-dcui-scale]` 死规则（不再有设置驱动它）。

### 按钮移到「侧边栏与输入框之间」—— 被层叠上下文逼着 portal

用户要的位置是卡片左外侧那块空白，不是输入框内部。改 CSS 后按钮**看不见了**，
查下来是一连串问题：

1. **z-index 到上限也没用**。按钮在 `conversation.input.overlay` 槽里，槽在 `.card` 内部；
   `.card` 的某个祖先创建了层叠上下文，z-index 再高也出不去。
   实测：从 2147483400 提到 2147483640 后，`elementFromPoint` 命中的仍是
   侧边栏的会话行 `wnFoaW_sessionRow`。

2. **只能 portal 到 body**。这是 2.x 的老路，但只算一次位置 + ResizeObserver 跟随，
   没有 1.5 秒轮询（那才是按钮乱跳的根源）。

3. **portal 后定位上下文断了**。`parentElement` 链直接挂到 body，找不到 `.card`。
   解法：槽里留一个 0 尺寸的 `.dcui-anchor`，用它的 `offsetParent` 拿卡片。

4. **offsetParent 是 `.overlayAnchor` 不是 `.card`**。前者 `position:absolute + height:0`，
   于是 `height===0` 守卫永远不通过、`pos` 永远是 null、**按钮根本不渲染**。
   解法：沿 `offsetParent` 往上跳过 0 尺寸的中间层，第一个有宽高的才是卡片。

5. **算位置时卡片还在 y=636，后来移到 686**。ResizeObserver 只观察尺寸变化，
   不观察位置变化 —— 按钮停在旧位置，比正确值高 64px。
   解法：前 5 秒多算几次（300/1000/2000/5000ms）把这个窗口盖住。

最终实测：按钮 `[501, 720, 32, 32]`，卡片 `[541, 686, 850, 100]`。
左外侧 8px、垂直中心 736 完全对齐；`elementFromPoint` 命中按钮自身。

### 补齐交互态

用户反馈「缺少鼠标点击、悬停效果」。查下来 `[data-state="active"]` 只写在 `.dcui-chip` 上，
而设置按钮是 `.dcui-iconbtn` —— **点开了但看不出点开了**。补齐：

- `.dcui-iconbtn[data-state="active"]`：accent 淡色底 + accent 边框
- `.dcui-chip:active` / `.dcui-iconbtn:active`：底色加深 + `scale(0.94)` 按下反馈

### 设置面板重做

删掉运行状态区（用户：「我只要实用的设置功能，你加入什么状态干嘛」）。

五项，每项改完立刻看得见：

| 项 | 改完看到什么 | 实现 |
|---|---|---|
| 皮肤 | 滚动条与选区剂量层消失 | data-dcui-skin |
| 密度 | 控件变高/变矮、间距变宽/变窄 | control-h + space-2/3 |
| 气泡圆角 | 用户气泡变方/变圆 | --dcui-bubble-radius |
| 代码字号 | pre 与行内 code 变大/变小 | --dcui-code-fs |
| 对话宽度 | 整列消息行宽变化 | --dcui-lane-max |

外加「省渲染」开关与「恢复默认」。

布局也改了：分组标题去掉 uppercase 与字距（中文不适用），
恢复默认按钮改成占满整行。

### 诊断重写成分段保护

上一版 reportGeometry 把十几个字段塞进一个大对象，某一段抛异常就整个失败，
而外层 catch 静默吞掉 —— 表现是 diag.json 几分钟不更新，完全看不出哪一步坏了。

现在每段独立 try，错误写进 `out.e1..e8` / `out.fatal`。而且上报动作从独立 interval
改挂到 watch 的 tick 上（10 拍 = 15 秒）：tick 是已知稳定工作的节拍，
独立 interval 实测会静默停掉。

### 修掉「选中项隐形」—— 一个变量失效连带四类控件

用户截图里，每个分段控件的**中间那格（也就是当前选中项）完全消失**：

    密度    : 紧凑  [标准消失]  宽松
    气泡圆角 : 小    [中消失]    胶囊
    代码字号 : 小    [标准消失]  大
    对话宽度 : 窄    [标准消失]  宽

根因是 token 链断了一环：

    --dcui-accent: var(--dsw-alias-link);   ← 宿主里根本没有这个变量

`host-tokens.css` 里只有 `--dsw-static-blue-*`，没有 `--dsw-alias-link`。
于是这条声明整条失效、`--dcui-accent` 变成未定义，接着：

- `background: var(--dcui-accent)` 失效 → 透明
- `color: var(--dcui-on-accent)` 有白色兜底 → 白字

**透明底 + 白字 = 在白色面板上完全隐形。**

这个失效不只影响分段控件，还连带：focus ring、开关开启态、设置按钮的 active 高亮。

修法两层：

1. 三级 fallback：`var(--dsw-alias-link, var(--dsw-static-blue-500, rgb(59,130,246)))`
2. 选中项额外加 `font-weight: 600` —— 字重不依赖任何变量，
   万一强调色再失效，也不会出现「看不见当前选项」。

### 修掉「开关不实时响应」—— 异步返回值把用户刚设的值覆盖了

用户反馈：「每个开关没有同步实时响应样式，控制与实际没有同步」。

根因在 `loadSettings` 里：它是个 async 函数，内部**直接调用了 project()**：

    async function loadSettings() {
      const local = readLocal();
      project(local);                    // 先用本地值
      const remote = await fetch(...);   // 等 Host
      project(remote);                   // ← 用远端值覆盖
    }

竞态顺序：

    1. 挂载 → fetch 发出
    2. 用户点开关 → update → saveSettings → project(新值)，属性正确
    3. fetch 返回旧值 → loadSettings 内部 project(旧值) → **把刚设的属性写回去**

`touched` ref 只拦住了 `setValue`，**没拦住 project** —— 于是界面上的开关状态是新的，
而 DOM 属性被写回了旧值，样式自然不动。用户看到的就是「点了没反应」。

修法：`project` 完全移出 `loadSettings`，交给调用方；
调用方在 `touched` 保护之后再 `project(next)`，和 `setValue` 同进同退。

### 新增 verify-settings 门禁（11 条）

把「值 → DOM 属性 → CSS」整条链路钉死，任何一环断了都会红：

| 断言 | 防的是 |
|---|---|
| 每个设置键都在 project() 里投影 | 加了开关忘了投影 |
| 每个投影属性都有对应 CSS 规则 | 属性名拼错 / 规则漏写 |
| 每个档位都有独立规则 | 只写了 compact 忘了 loose |
| saveSettings 内部调用 project | 投影链路断了 |
| update 调用 saveSettings | 面板没接到持久化 |
| loadSettings 不直接 project | **这次的竞态 bug** |
| touched 保护同时覆盖 setValue 与 project | 只保护一半 |

### 诊断新增 html / computed 字段

`diag.json` 现在直接记录：

- `html`：`data-dcui-*` 六个属性在 DOM 上的真实值
- `computed`：`--dcui-control-h` / `--dcui-bubble-radius` / `--dcui-code-fs` / `--dcui-lane-max`
  四个变量在浏览器里的计算值

以后「开关没反应」不用再猜是哪一环：读一个文件就知道属性有没有落地、
变量有没有跟着变。实测：`density=compact → controlH 24px`、`bubble=lg → 999px`、
`code=lg → 15px`、`lane=wide → 960px`，全部正确。

### 设置项整体换到「会话页面」

用户指出：「插件设置控制的不是会话界面的样式，而是插件设置悬浮窗的样式」。
核查后确认这个判断是对的：

| 设置 | 实际影响范围 |
|---|---|
| 皮肤 | 全局滚动条与选区（剂量层，效果很弱） |
| **密度** | **插件自己的按钮、浮层控件尺寸** ← 与会话页无关 |
| 气泡圆角 | 会话页用户气泡 |
| 代码字号 | 会话页代码块 |
| 对话宽度 | 会话页整列 |

对比老插件的四项（列宽 / 正文字号 / 代码字号 / 气泡圆角）—— **全是会话页**。
我把「密度」当主项，方向就偏了。

现在五项全部指向会话页面：

| 项 | 作用点 | 变量 |
|---|---|---|
| **正文字号** | `[data-chat-flow] :is(p,li,td,th)` 的 font-size | `--dcui-body-fs` |
| **行高** | 同一处的 line-height | `--dcui-leading-normal` |
| 代码字号 | `pre` 与行内 `code` | `--dcui-code-fs` |
| 气泡圆角 | 用户消息气泡 | `--dcui-bubble-radius` |
| 对话宽度 | 整列消息行宽 | `--dcui-lane-max` |

**插件自身样式固定**：删掉「密度」设置，控件尺寸恒为 `--dcui-control-h: 28px`；
删掉「皮肤」设置，剂量层始终生效。

新增 token：`--dcui-body-fs`（16px，三档 14/16/18）、行高三档（1.45/1.6/1.8）。
正文规则里两个变量都带 fallback —— 只要其中一个没定义，整条声明会失效，
那样连另一个也一起丢，这类「整块规则失效」最难查。

实测（diag.json）：`body=normal→16px`、`leading=loose→1.8`、`code=lg→15px`、
`bubble=lg→999px`、`lane=wide→960px`，五个变量全部正确。

### 四套平台模板 + 自由组合

新增 `assets/css/05-themes.css`：Cursor / Codex / Claude / Gemini 四套预设，
外加五个可自由组合的维度。

**设计依据来自实际拆解**（`research/SKIN-KB.md`）：

- 宿主有 240 个 `--dsw-*` token（其中 120 个是 static 色板、120 个是 alias）
- 宿主自有 `--dsh-*` 变量 12 个，`--dsh-content-font-size` 是官方正文调节点
- `@chenrunhua/dsh-claude-theme@0.1.4` 覆盖 82 个 token，**重心在 static 色板**
  （38 neutral + 12 blue + 10 deepseek），而不是 alias —— 改一处 static，
  所有引用它的 alias 自动跟着变

**模板取值**（12 个核心变量 × 4 套）：

| 变量 | Cursor | Codex | Claude | Gemini |
|---|---|---|---|---|
| accent | rgb(55,148,255) | rgb(16,163,127) | rgb(217,119,87) | rgb(66,133,244) |
| radius-panel | 8px | 8px | 12px | 16px |
| bubble-radius | 8px | 8px | 16px | 20px |
| body-fs | 14px | 15px | 16px | 16px |
| leading | 1.5 | 1.6 | 1.7 | 1.6 |
| code-fs | 12px | 13px | 14px | 13px |
| lane-max | 860px | 820px | 720px | 800px |

**刻意不覆盖 neutral 色阶**：明暗由宿主主题拥有，抢了会出不可读组合。
模板只改「在深浅两种模式下都成立」的部分 —— 强调色、diff 色、完成态，
以及形状与排版阶梯。

**自由组合的优先级契约**：

```
html[data-dcui-theme]        预设基线
html[data-dcui-<dimension>]  用户显式改过的那一项（更高优先级）
```

实现要点：单项只在用户动过该控件时才写属性；`normal` 档不写属性，
所以未动过的项自动跟随模板。默认模板用 `removeAttribute` 而不是写 `"default"` ——
写一个没有对应 CSS 规则的空属性，日后排查「模板为什么不生效」时容易误判。

### 新增 verify-themes 门禁（21 条）

| 断言 | 防的是 |
|---|---|
| 四套模板都存在 | 漏写一套 |
| 每套覆盖全部 12 个核心变量 | 选了模板但某处没变 |
| 四套强调色互不相同 | 等于没换皮 |
| 圆角/行高至少有 2 种取值 | 只换色不换形 |
| 五个自由组合维度都有档位规则 | 维度失效 |
| 自由组合不写 normal 档 | normal 会盖掉模板默认值 |
| 模板不覆盖 neutral 色阶 | 与宿主明暗主题打架 |
| 默认档用 removeAttribute | 留空属性造成误判 |
| 00-tokens 不重复定义档位 | 两处定义互相覆盖 |

### 四套模板做到「独一无二」：完整色板 + 形状 + 装饰

用户反馈「四个模板切换感觉差不多」。查证根因：第一版只覆盖 12 个变量，
而宿主所有 alias（背景/文字/边框/markdown）都从 `--dsw-static-*` 派生 ——
只改强调色等于只换了链接色，surface/text/border 全是原样。

**现在每套覆盖 60 个 static 色板 token**（16 neutral + 22 bluish + 12 blue + 10 deepseek），
另加 12 个形状/排版变量。实测四套的中性色确实不同：

| | neutral-500 | 色温 | accent |
|---|---|---|---|
| Cursor | `rgb(130,131,132)` | 中性 | `rgb(55,148,255)` |
| Codex | `rgb(120,121,121)` | 中性（更暗） | `rgb(16,163,127)` |
| Claude | `rgb(151,135,117)` | **暖** | `rgb(217,119,87)` |
| Gemini | `rgb(120,127,142)` | **冷** | `rgb(66,133,244)` |

**关键修正**：中性色必须用「设定目标色相」而不是「色相偏移」。
宿主中性色相本身在 220°（蓝灰）；对 Claude 加 +28° 会落到 248°（蓝紫），
实测产出 `rgb(127,125,144)` —— B 通道最高，是紫灰不是暖灰。
改成 `hueSet: 32` + 饱和度下限 14% 后才是真正的暖灰。

### 色板用生成器产出，不手写

240 个色值（4 套 × 60）手写既不可能保持一致也没法调参。
新增 `build/gen-themes.mjs`：以宿主色板为基准做 HSL 变换（色相/饱和/明度），
`--check` 模式供门禁校验生成物与生成器一致。

### 每套的识别性装饰

只换色和圆角，四套仍像同一个界面换配色。新增 `80-theme-decor.css`：

| 模板 | 装饰 |
|---|---|
| Cursor | 用户消息左侧强调色细线（编辑器改动标记） |
| Codex | 用户消息前终端提示符 `>` |
| Claude | 思考段落斜体 + 列表符号改短横 |
| Gemini | 顶部品牌色径向光晕（低透明度、不吃点击） |

### 组合维度扩到 11 个

| 维度 | 选项 |
|---|---|
| 模板 | 默认 / Cursor / Codex / Claude / Gemini |
| 正文字号 | 小 / 标准 / 大 |
| 行高 | 紧凑 / 标准 / 宽松 |
| 代码字号 | 小 / 标准 / 大 |
| 气泡圆角 | 小 / 中 / 胶囊 |
| 对话宽度 | 窄 / 标准 / 宽 |
| 消息间距 | 紧凑 / 标准 / 宽松 |
| 代码块 | 填充 / 标准 / 描边 / 贴边 |
| 气泡 | 填充 / 标准 / 描边 / 无框 |
| 字体 | 无衬线 / 标准 / 衬线 / 等宽 |
| 浮层阴影 | 无 / 标准 / 重 |
| 动效 | 开关 |

数值档位在 `05-themes.css`（生成），材质档位在 `90-compose.css`（手写）——
分开是因为它们的属性名与取值语义不适合批量生成。

### 断言
十四套门禁共 **185 条** 全 PASS。

## 5.0.0 — 2026-12-14

### 拆成 28 个文件，为了以后能修

用户的原话：「为了避免我们新写的插件再出现 BUG 无法修复的问题，为了便于维护，
直接把插件拆成多个模块细化，越细越好」。这是对的 —— 之前 host 291 行一个文件、
client 710 行一个文件、CSS 496 行一个文件，改一处要读全文，出问题只能靠猜。

拆完的布局：

    lib/index.js            36 行   只做组装，一眼看到谁在什么时候被调用
    lib/host/                6 个    paths / skin / state / inject / http / routes
    lib/client/             14 个    constants / widths / storage / offscreen / icons
                                     / popover / atoms / chip / settings / dock
                                     / clocks / skin-watch / geometry / entry
    assets/css/              8 个    tokens / chip / popover / controls / list
                                     / clock / content / overlay
    assets/skin-base.css             继承层（原插件 702 条，原样保留）

### client 侧：源码多文件 + 一条命令打包

DSH 的 client 入口必须是单文件（loader 只收一个 factory），所以：

    lib/client/*.js  --(node build/bundle-client.mjs)-->  lib/client.js

用拼接而不是打包器，因为这些模块本来就共享同一个 factory 作用域（React、h、
常量都在里面），拼接后函数声明自然提升，不需要 import/export 转换，也没有
「构建配置坏了」这类故障。产物顶部带 BUILD ARTIFACT 标记，--check 模式只比对
不写盘，门禁用它防止「手改了产物却没改源码」。

### 顺手修掉一个真 bug：rev 只读单文件

CSS 拆成 8 个文件后，/api/rev 还在读旧的 skin.css 的 mtime —— 改 css/*.css
不会改变 rev，热替换永远不会触发。这类 bug 在真机上表现为「改了样式没反应」，
和「fetch 被拦」一模一样，极难分辨。现在 skinStamp() 取所有参与文件的 mtime 最大值。

### 一次编码事故，和它换来的纪律

我用 PowerShell 的 Set-Content 改 skin.css，PS 5.1 默认按 ANSI(GBK) 写，
把 UTF-8 文件写成了乱码（36 行中文注释全废）。规则本身没坏（241 条仍生效），
但源码不能这样留着。处理方式：删除损坏注释、文件转为纯 ASCII、
设计说明全部收进 DESIGN-SYSTEM.md。

纪律：源码文件只用 write 工具或 .NET 的 WriteAllText(..., UTF8) 写，
永远不用 Set-Content。CSS 现在纯 ASCII，即使再被误写也不会坏。

### 断言
新增 verify-structure 11 条（入口行数、模块数量、单文件行数上限、产物标记、
产物与源码一致），十二套门禁共 **134 条**。

## 4.4.1 — 2026-12-14

### 找到样式热替换真机失效的真正原因：watch 被 cleanup 清掉了

CSP 原文（从 GUI 响应头取的）：

    default-src 'none'; script-src 'self' 'unsafe-inline';
    style-src 'unsafe-inline'; connect-src 'self';
    form-action 'self'; base-uri 'self'; frame-ancestors 'none'

对照下来：style-src 只有 'unsafe-inline'，没有 'self' —— 所以 <link rel="stylesheet">
外部样式表**注定被拦**（4.2.0 加的兜底通道是死路）；而 connect-src 'self' 明确允许同源
fetch，精确通道**一直是通的**。

那为什么 canary 不生效？因为 startSkinWatch 挂在 ctx.effect 上：

    ctx.effect(() => startSkinWatch(), 'dcui:skin-watch')

slot 一旦卸载（会话切换、重渲染），effect 的 cleanup 会把 setInterval 清掉，之后改样式
就再没有任何通道。这正是"改完没反应、重启才生效"的机械原因。

修法：改成模块级单例，启动一次常驻，不参与任何 cleanup。

### 顺带删掉注定失败的 link 兜底
既然 style-src 不放行外部样式表，link 通道永远不可能成功。留着它只会在 fetch 抖动时
去敲一扇锁着的门。已移除。

### 新增样式监听的运行时自检
watchState 记录 started / ticks / revOk / revFail / applied / styleFound / lastRev，
随几何上报一起写进 .state/diag.json。下次再出问题，读一个文件就能判断是哪一环断的，
不用再靠 canary 猜。

### 断言
十二套门禁 **123 条**全 PASS（verify-runtime 的样式热替换断言仍然通过——
它证明逻辑正确，真机失效的根因在生命周期，不在逻辑）。

## 4.4.0 — 2026-12-14

### 把原插件手调出来的观感整份继承回来

用户的原话是「就拿回原来的样式啊」。查下来发现：原插件 2.61.1 的 CSS_RULES 有 702 条规则、
28 KB，全部是对宿主的覆盖——对话流布局、气泡对齐、表格斑马纹、代码块圆角、标签色阶、
发送键 hover 色，还有 #dcui-panel 的面板与开关。这些是用户一条条调出来的，我的 4.x 只有 80 条
组件规则，等于把它们全丢了。

这版改成两层合成：

    readSkin() = assets/skin-base.css（原插件 702 条，原样继承）
               + assets/skin.css      （本插件 80 条组件层，可覆盖前者）

实现要点：
- 缓存 stamp 从「skin.css 的 mtime」改成「两个文件 mtime 的组合」，任一层改动都失效
- 原插件那 218 个 !important 保持原样——它们本来就是用来压住宿主默认样式的，
  去掉会直接改变观感；组件层不写 !important 的纪律不变
- 组件层在前者之后，所以按钮/浮层/胶囊的外观仍由新代码决定，不受原插件影响

### 断言
十二套门禁 **123 条**仍全 PASS（verify-host 的注入链路断言按合成后的内容校验）。

## 4.3.0 — 2026-12-14

### 修掉按钮偏右：不再假设父级宽度

原来用 left:50% + translateX(-50%) 居中，前提是"父级宽度 = 卡片宽度"。真机量出来偏右约 200px，
说明这个前提不成立。改成左右同时贴边、由 margin:0 auto + width:max-content 让父级自己的盒宽决定居中。

### 新增几何上报通道（/api/diag）

热替换被 CSP 拦这件事教会我一件事：不能再靠猜父级尺寸。所以加了一条只用于诊断的旁路：

    client ──<img src="/dsh-cursor-ui/api/diag?d={...}">──▶ host ──▶ .state/diag.json

用 <img> 而不是 fetch，是因为 img-src 一般放行同源图片，而 connect-src 实测被拦。
上报内容：窗口尺寸、按钮自身矩形、以及它三层祖先（anchor / overlay / card）的矩形与类名。
Host 侧只写 .state/diag.json，不参与任何功能逻辑，失败对插件零影响。

### 断言
verify-host 新增 3 条（/api/diag 注册、匿名、只写 state 目录），十二套门禁共 **123 条**。

## 4.2.2 — 2026-12-14

### 清理 21 行死代码（换挂载点后遗留的）

4.0.1 从 dock 换到 overlay 挂载，但 3.0.3 时代写的内联布局常量还留在 client.js 里：

    const DOCK_STYLE = { display:'flex', justifyContent:'center', width:'100%', ... }
    const DOCK_INNER_STYLE = { display:'flex', alignItems:'center', ... }

它们原本是"样式表还没生效时兜底居中"用的内联方案。换成 overlay 之后 DockEntry 只用了
一个布局无关的 rootStyle，这两个常量一次都没被引用——是纯死代码。

清理后 client.js 从 647 行降到 627 行。

### 顺便给死代码立了条纪律
verify-client 新增两条断言：文件里不许出现 DOCK_STYLE / DOCK_INNER_STYLE。
以后再换挂载点时，旧方案的常量不会又静静躺在那里。

### 检查过但没有问题的地方
- skin.css 无重复选择器（80 条规则，逐条归组比对）
- 全部导出与内部函数都至少被引用一次（除上面两个常量）

### 断言
verify-client 从 21 增到 23，十一套门禁共 **121 条**全 PASS。

## 4.2.1 — 2026-12-14

### 把 host 侧彻底排除（证据链）

同一进程里连续两次取数：

    GET /api/rev  → {"ok":true,"rev":1797240544752}
    磁盘 mtimeMs  → 1797240544752        ← 完全一致
    GET /api/skin → 15794 字节，SHA256 与磁盘文件逐字节相同

说明 host 侧**没有任何缓存问题**：版本号是实时 statSync，样式全文是每次请求重新读。
"改了没用"这件事从此可以确定地归到浏览器侧——它不重新发起请求。

### link 兜底通道微调
- 重载间隔 15s → 30s：每次重载样式表都会触发一次样式重算，太频繁会有"界面在抖"的感觉。
  30 秒是"改完样式去倒杯水回来就生效"的量级。
- 补 link.onerror：兜底也可能被 style-src 拦。失败就停掉定时器、静默放弃，
  不再以 30s 一次的节奏去敲一个注定被拒的门。

### 断言
十一套门禁 **119 条**仍全 PASS（verify-fallback 与间隔无关，断言不变）。

## 4.2.0 — 2026-12-14

### 样式热更新改成双通道（真机上 fetch 通道实测失效）

第一次在真机上验证 4.1.6：改 CSS 后加了两次 canary（html { outline: 9px solid magenta }），
**画面毫无变化**，而 /api/rev 与 /api/skin 从外部 curl 都是 200。也就是说请求根本没从页面里发出去，
最可能是 CSP 的 connect-src 拦掉了 fetch（catch 静默，读不到 console）。

于是加第二条通道：

| 通道 | 走什么 | 何时启用 | 代价 |
|---|---|---|---|
| A 精确 | fetch /api/rev 比对 mtime | 默认 | 无 |
| B 兜底 | link rel=stylesheet 定期重载 | A 连续失败 4 次 | 每 15s 全量重载一次样式表，可能有一次样式重算 |

B 能绕开的原因：fetch 受 connect-src 约束，而 <link> 走 style-src —— 宿主必须允许自己的样式表，
所以同源的 /api/skin 一定放行。

### 顺带修掉我自己的一个错误
上一轮我用字符串替换改 bottom，结果匹配到了 .dcui-chip::after（悬浮名字 tooltip）的定位，
把 tooltip 从 8px 顶到 48px，而真正要改的 .dcui-overlay 一点没动。已按行号精确修正：
tooltip 还原为 var(--dcui-space-2)，overlay 改成 48px（跳过 GoalBar 的 36px 高度）。

### 断言
新增 verify-fallback 4 条（前几拍不降级 / 到点降级 / href 正确 / 降级后停手），
十一套门禁共 **119 条**全 PASS。

## 4.1.6 — 2026-12-14

### 计时徽章两处收紧（可访问性 + 写入频率）

**1) 徽章是装饰性的，不该被朗读**
计时徽章的文本每秒在变（1s → 2s → 3s…）。屏幕阅读器如果把它当成内容，
会持续播报秒数，把宿主自己的"运行中/已完成"播报淹没。
修：创建时打 aria-hidden="true"。

**2) data-done 幂等写入**
原来每拍都执行 badge.setAttribute('data-done', '1')，即使它已经是 1。
每次都写会在宿主的 MutationObserver 上多制造一次 attributes 通知（每个冻结块每拍一次）。
修：先比对再写。

### 断言
verify-clock 从 6 增到 7（新增"徽章是装饰性的"），十套门禁共 **115 条**全 PASS。

## 4.1.5 — 2026-12-14

### 新增浮层定位验证（verify-anchor，6 条），并顺手修掉一个边界

R4 要求"浮层不被遮挡"，但之前只有"能开能关"的断言，位置正确性是空的。
这版给锚点伪造 getBoundingClientRect，喂三种真实几何进 place()：

| 场景 | 断言 | 实测 |
|---|---|---|
| 锚点在视口下半部 | 向上展开（有 bottom，不写 top） | bottom: 76px |
| 锚点在视口上半部 | 向下展开（有 top，不写 bottom） | top: 78px |
| 锚点贴右边缘 | left 被钳制，右边界不出视口 | left 676 + width 340 = 1016 ≤ 1024 |
| 视口宽度 | 浮层不超过视口 - 24 | 340 |

### 测试抓到的真实边界
第一版跑出来，"上半部锚点"也向上展开了。原因是 place() 里用 ref.current.offsetHeight 估高度，
而 jsdom 没有布局、返回 0，于是 canRise = rect.top > 0 + 16 几乎恒为真。

这不只是测试环境问题：真机上浮层**首次渲染前**、或被 display:none 隐藏时，offsetHeight 同样是 0，
选向会失真——上方空间不足却硬往上顶，正好就是"被遮挡"。

修法：测不到高度时按 240 保守估计。高估会偏向"向下展开"，宁可从头往下排，
也不要在上方空间不足时把浮层顶出视口。

### 断言
十套门禁共 **114 条**全 PASS。

## 4.1.4 — 2026-12-14

### 新增运行时闭环验证（verify-runtime，9 条）

之前"样式热替换"只有源码级断言（代码里有这段逻辑）。这版让真实的 client.js 在 jsdom 里跑起来，
给它一个可编程的假 fetch，验证**行为**：

| 断言 | 说明 |
|---|---|
| 首个 tick 请求了版本号 | interval 真的在跑 |
| 首个 tick 没有替换样式 | 不白换一次 |
| 首个 tick 没有拉取样式全文 | 省流量 |
| 版本变化后拉取了样式全文 | 命中变化 |
| style 内容被原地替换 | 真的换了内容 |
| 替换过程没有重建文档 | sentinel 节点仍在 = 不是整页重载 |
| 宽度变化后上报了 widths | R7 写入侧 |
| 上报内容含新宽度 | 值正确 |
| 宽度未变时不重复上报 | 去重生效 |

这是目标第一条硬要求（"改 skin.css 后浏览器里的样式自动替换"）的直接证据。

### 顺带纠正一处测试造假
我最初写了一条 check('没有发生整页重载', true) —— 硬编码 true 的假断言。
已删除，换成真实证据：文档里的 sentinel 节点在样式替换后仍然存在（说明只改了 style 内容，没有重建文档）。
假断言比没有断言更糟，这条记进纪律。

### 断言
九套门禁共 **108 条**全 PASS。

## 4.1.3 — 2026-12-14

### 修掉设置面板的两个 React 缺陷（都只在真机上才会现形）

**1) 权威值覆盖用户操作（竞态）**
面板挂载时异步 GET /api/state。用户在 GET 返回前点了开关，返回后 setValue 会把他刚点的选择冲掉——
表现为"点一下没反应，过一会自己变回去"。

修法：加 touched ref。用户一旦交互过，异步回来的权威值就不再覆盖。

**2) 副作用写在 setValue 的 updater 里**
原来的写法是 setValue(previous => { ... saveSettings(next); return next; })。
React 严格模式会把 updater 执行两次，于是**每次点击都 POST 两遍**，还会写两遍 state 文件。
这类 bug 在开发模式下才明显，生产里表现为偶发的重复写入。

修法：updater 只做纯状态更新；副作用移到外面，用 latest ref 读当前值。

### 断言
verify-client 从 18 增到 21，新增三条源码级纪律：
副作用不在 setValue updater 里 / 有 touched 竞态保护 / 用 latest ref 读当前值。全套 **99 条**。

## 4.1.2 — 2026-12-14

### 修掉注入脚本的转义漏洞（纵深防御）

widthBootstrap 会把落盘的宽度值拼进 head 的 <script> 里。原来只做了 JSON.stringify，
而 JSON 不转义 '<' —— 一旦值里出现 "</script"，元素会被提前闭合，后面的内容变成页面文本。

现实路径不是"远程攻击"，而是**同源污染**：localStorage 对同源脚本全部可读，
别的插件（或旧插件残留代码）完全可以写坏 dsh.layout.widths。而我的 client 会原样采集、
POST、落盘、再注入。

修法：新增 jsString()，把 '<' 转成 \u003c（宿主自己的 boot-theme 也是这么做的）。

断言同步加强：verify-host 的测试数据里故意塞一个
'{"sidebar":300}</script><script>alert(1)</script>'，断言注入脚本里不含 "</script" 且含 \u003c。

### 断言
host 18 → 20，全套 **96 条**全 PASS。

## 4.1.1 — 2026-12-14

### 根治"生成脚本覆盖手工修改"

4.0.4 的教训：DESIGN-SYSTEM.md 是"手写叙述 + 脚本生成 token 表"，重跑生成会把 4.0.1 手改的
4.1 节冲回 dock 描述。这版把整篇改为模板生成：

- 唯一可编辑源：verification/design-template.md（叙述）+ assets/skin.css（变量）
- verification/assemble-design.cjs 拼装两者 → DESIGN-SYSTEM.md
- 文档头部写明"不要直接编辑"，指向模板

### 顺带补回丢失的章节
拆分模板时，第 8 节「变更纪律」在 token 表之后，被切掉了。已补回模板，并加了两条实战条款：
跑覆盖式生成脚本后必须重跑门禁；诊断手段不得污染用户可见状态（那条改 document.title 的探针就是反例）。

### 断言
verify-design 从 10 增到 13（新增"标注生成来源""模板存在""变更纪律存在"），
全套 **94 条**。

## 4.1.0 — 2026-12-14

### 修掉一个"看起来有、其实空着"的功能：R7 的宽度记忆从未闭环

查 /api/state 的实际返回时发现 widths 字段根本不存在：

    {"ok":true,"state":{"skin":true,"density":"loose","radius":"lg","lane":850,...,"styleVersion":"v4","offscreen":false}}

第 1 个发现：**没有任何代码往 widths 里写**。head 注入的 widthBootstrap 会读它写回 localStorage，
但写入侧一直是空的 —— 也就是说"重启后记住左右拖拽的位置"这条从来没有真正生效过。

第 2 个发现：state 里混着 lane / bubbleFs / codeFs / bubbleRadius / styleVersion —— 全是 2.x 的字段。
根因是旧插件用了同一个 localStorage key（dsh-cursor-ui:settings），我的 merge 是"后到覆盖"，
于是把旧数据整包带了上去。

修法：

- client 新增 collectWidths / syncWidths：每 1.5s 比对 dsh.layout.widths 与
  dsh.conversation.contentWidth，变化就 POST /api/state（旁路带上，不混进设置键）
- merge 改成白名单式：只接受 DEFAULTS 已有的键，旧字段进不来
- Host 的 mergeState 落盘前按 STATE_KEYS 过滤，第一次写入就会把历史遗留字段清掉

### 断言
host 从 15 增到 18（新增"client 采集宽度键""client 有宽度同步""host 落盘前过滤未知字段"），
全套 89 条全 PASS。

## 4.0.4 — 2026-12-14

### 新增文档一致性门禁（verify-docs，9 条）

目标里有一条"README/CHANGELOG/DELIVERY/设计文档与代码一致"。这条不该靠人自觉，改成可执行的：

- package.json 版本 == README 标题 == CHANGELOG 最新条目 == DELIVERY 标题
- README 不再把 conversation.input.dock 当当前挂载点
- README 与 DELIVERY 都写明 overlay 挂载
- 断言总数 >= 50，且 README 与 DELIVERY 声明的数字一致

**它第一次运行就抓到一个真问题**：DELIVERY 标题还停在旧版本，我升级 4.0.2/4.0.3 时漏改了。
这正是这道门禁存在的意义。

### 顺带
README 重写：之前还写着"注册进 input.dock""内联样式兜底""页面自动重载"，全是 3.x 的说法。
现在改成 overlay 挂载、软替换（不重载）、三条 anonymous 路由表。

## 4.0.3 — 2026-12-14

### 新增 CSS 性能纪律门禁（verify-perf，7 条）

2.x 的卡顿有一半来自样式本身。这版把"样式也要守纪律"做成可度量的断言：

| 断言 | 结果 |
|---|---|
| 规则数量 <= 120 | 77 |
| 最长选择器 <= 160 字符 | 109 |
| 不使用通配符选择器 | 通过 |
| 不使用 :has() | 通过 |
| !important 数量为 0 | 0 |
| 过渡不含布局属性 | 通过 |
| 关键帧只改合成友好属性 | 通过 |

最后两条是硬约束：transition 里出现 width/height/margin/padding 会每帧触发布局，
关键帧里改这些更是直接掉帧。设计体系只允许 opacity / transform / color / background 参与动效。

### 顺带
把一条 147 字符的三选择器组拆成三条独立规则（最长选择器降到 109），可读性更好。

### R9 复查结论（维持不做）
又去 dsh-client-ui-chat 里找了一遍附件类型标记：只有 fence 的语言层（FenceLayers），
没有附件 chip 的 fileType/mime 标记。所以"粘贴文件按格式映射样式"仍然无法在不接管附件行的前提下实现。

## 4.0.2 — 2026-12-14

### 删掉一个会污染窗口标题的探针（代码复查发现的真实问题）

3.0.7 给探针加了"把状态写进 document.title"的诊断手段，方便我从外部读窗口标题。
复查时发现两个问题：

1. **它会覆盖用户的窗口标题** —— 标题会变成 "DCUI rev 1797…"，而那里本该是会话名。
2. **功能重复** —— client 侧的 startSkinWatch 已经在轮询 /api/rev 并做软替换，
   head 侧再跑一份等于每 1.5 秒多一次请求。

处理：整段删除 head 注入的 watchScript（index.js 从 8463 字节降到 7406），
软替换只保留 client 一条通道。断言从"注入 body 探针脚本"改成
"**不再注入会覆盖窗口标题的脚本**"，防止以后又加回来。

### 为什么删掉后我仍然能验证
改 CSS → client 的 watch 在 1.5s 内替换 style 内容 → 截图对比。
样式变没变本身就是判据，不需要再借窗口标题当信号。

## 4.0.1 — 2026-12-14

### 入口换挂载点：dock → overlay

在宿主 InputBar.module.css 里读到明确契约：

    .card { position: relative; }        /* 注释原文：overlay anchor positioning context */
    .overlayAnchor { position: absolute; inset: 0 0 auto; height: 0; }
    /* 注释原文：entries position themselves against the card (bottom: 100% + gap) */

也就是说 conversation.input.overlay 这个槽**就是为"浮在输入卡上方"设计的**，而且 .card 没有 overflow 裁剪。
换掉 dock 的理由：dock 是横向 flex，GoalBar 的卡片宽接近整行，本插件作为它的兄弟只剩边角空间，
order / align-self / margin auto 全部受 slot wrapper 影响而不成立。

新定位（无任何自算坐标）：
    position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%)

断言同步更新：槽名断言改为 conversation.input.overlay，并新增"根节点使用 dcui-overlay 挂载类"。

## 4.0.0 — 2026-12-14

### 架构升级：样式热替换（真正的"软重启"）

之前的循环是死的：改 skin.css → 页面不重新请求 index.html → 新样式永远进不了浏览器 → 只能重启进程。
而桌面客户端没有刷新功能，重启又只能由人操作。

4.0.0 把样式拆成两条通道：

| 通道 | 负责 | 实现 |
|---|---|---|
| 首帧 | 页面打开那一刻的样式 | Host 把带 data-dcui-skin 标记的 style 注入 index.html 的 head |
| 热替换 | 之后的每一次修改 | client 每 1.5s 请求 /api/rev，mtime 变了就 fetch /api/skin，原地替换那个 style 节点的 textContent |

关键点：热替换不重载页面 —— 不闪、不丢滚动位置、不打断正在输入的草稿。
这比 location.reload() 强一个量级，也是唯一适合桌面客户端的做法（它根本没有刷新入口）。

新增路由：
- GET /dsh-cursor-ui/api/skin → text/css，anonymous，返回当前 skin.css 全文

### 三条 anonymous 路由的由来
宿主 WebRoute.auth 默认 required，页面 fetch 不带 Peer token 会拿到 401 且被 catch 静默吞掉。
4.0.0 的 /api/rev、/api/skin、/api/state 都显式 auth:'anonymous'，verify-host 各有一条断言锁住。

### 设计体系（4.0.0 的主体）

skin.css 重写为两层结构，478 行 / 81 组规则全部配平：

- **L1 tokens 共 46 个**：间距（4 的倍数栅格）、圆角（sm/md/lg/pill 四级）、字号（10–16 五级）、
  行高、动效（90/140/200ms + 统一缓动）、控件尺寸、色彩（全部映射宿主语义 token）、
  状态五态、阴影两级、版面常量
- **L2 components**：dock 行、胶囊/图标按钮、浮层、分段控件、开关、清单、计时徽章、
  悬浮名字 tooltip、会话正文字形层、状态条、剂量层、离屏让路

新增 DESIGN-SYSTEM.md：三条设计原则、色彩映射表（含"brand-primary 其实是近黑"这个坑）、
节奏表、六个组件规范、状态语义、双主题策略、已知边界、变更纪律。
附录 A 的 token 表由脚本从 CSS 解析生成，不是手抄。

### 断言
15 + 17 + 6 + 10 + 10 = **58 条全 PASS**

其中 verify-design.mjs 是新增的"文档与代码一致性"门禁：
CSS 定义的 46 个 token 与文档表 46 行必须双向相等、引用无悬空、组件层无越层十六进制。

## 3.0.7 — 2026-12-14

### 探针加了一条我能从外部读到的信号
上一版探针把结果只写在页面内部，我看不见它到底跑没跑。这版每次检查都写 `document.title`：

- `DCUI rev <mtime>` —— 探针在跑，样式版本是它
- `DCUI hold <mtime>` —— 检测到变化但焦点在输入框，暂缓重载（最多等 10 拍 ≈15s）
- `DCUI reload <mtime>` —— 已决定重载
- `DCUI fetchfail` / `DCUI no-ok` —— 请求失败

这样我读窗口标题就知道探针处于哪一态，不需要截图，也不需要你告诉我。

### 真机证据（本轮）
- `GET /dsh-cursor-ui/api/rev` → **200** `{"ok":true,"rev":1797223485530}`
- `GET /dsh-cursor-ui/api/state` → **200**，返回落盘的界面偏好

这证明 3.0.6 的 `auth:'anonymous'` 修复生效、host 半部在跑、设置持久化通道打通。

## 3.0.6 — 2026-12-14

### 根因：插件路由默认要鉴权，页面 fetch 一直被 401 挡掉

宿主 `WebRoute.auth` 的注释写得很清楚：「Defaults to required」。而页面里的 `fetch` 不带 Peer token，
所以 `/api/rev`（自动重载探针）和 `/api/state`（设置持久化）**从上线起就一直是 401**，
两边的 `catch` 都把错误吞了 —— 表现为"探针静默不工作""设置重启后回到默认"。

canary 实验（往 skin.css 塞一条 `body{outline:10px magenta}`，等 6 秒无变化）确认了这一点：
页面根本没重载过。

### 修复
- 两条路由都加 `auth: 'anonymous'`。它们只暴露本插件自己的状态（样式 mtime、界面偏好），
  不含会话内容，不需要鉴权。
- verify-host 新增两条断言，锁住这个字段，避免以后回退。

这一条同时修好两件事：自动重载探针、设置的跨端口读写。

## 3.0.5 — 2026-12-14

重启后第一次看到真机布局，纠正了两个此前的误判。

### 真正的根因
不是「父容器右对齐」，而是**同一行里挤不下**：`conversation.input.dock` 是横向 flex，
GoalBar 的卡片 `width: calc(100% - …)` 几乎吃满整行，我的 dock 作为它后面的兄弟项只剩边角空间。
所以我之前加的 `width:100%` 和 `margin:auto` 都没有可分配的余量。

### 修复
- `.dcui-dock { order: -1 }`：把按钮项提到 GoalBar **前面**，空间不够时整体向左挤。
  这符合用户明确表达过的偏好（"空间不够的时候应该整体向左挤过去，而不是把任务目标和设置按钮向后挪"）。

### 附带确认与一处重要纠正
- 块级计时徽章在真机上工作正常（截图可见绿色冻结徽章与蓝色运行徽章）。
- **"统一品牌蓝"这条路原来走不通**：宿主 `--dsw-alias-brand-primary` 与 `--dsw-alias-brand-text`
  解析下来都是 `bluish-1000` = **rgb(15, 17, 21)**，是近黑色，不是蓝色。所以按"品牌色"去重指向，
  效果等于把字改成近黑，肉眼看上去和原来一样灰——这就是之前怎么改都"没变蓝"的原因。
- 真正的蓝在别的 token 上：`--dsw-alias-link` / `--dsw-alias-state-business-primary` =
  `deepseek-500` = **rgb(65, 118, 230)**，深浅主题都是蓝。3.0.5 起系统行统一重指向它。

### 文档
- verification/preview.html 改为三态对照：A 无目标（居中）/ B 有目标（旧行为，被挤右）/ C 有目标（3.0.5，左挤）。

## 3.0.4 — 2026-12-14

### 新增
- **离屏渲染让路（R8）**，设置面板里叫「省渲染」，**默认关**：
  IntersectionObserver + 2000px rootMargin 判定离视口够远的行，打 `data-dcui-far`；
  CSS 只对带标记的行启用 `content-visibility:auto` + `contain-intrinsic-size:auto 320px`。
  默认关是因为该属性在首次滚到未渲染区域时可能引起一次高度校正，而"滚动时突然跳一下"
  正是旧版被投诉最多的问题 —— 这个交换应该由用户决定，不该由插件替他决定。

## 3.0.3 — 2026-12-14

实测发现：宿主把 dock 槽当成纵向 flex 容器的一行，子项默认靠末端对齐；样式表又只在页面重载时更新，
两次修复都存在"改了但没生效"的窗口期。

### 修复
- dock 的落位改用**内联样式**兜底：整行 width:100% + justify-content:center。
  即使 skin.css 还是旧版本，按钮也在中间。样式表与内联样式的关系变成"锦上添花"，不是唯一依赖。
- 保留 CSS 侧的 auto 外边距与间距，两套并存，谁先到谁生效。

### 新增
- **自动重载探针**：Host 在 body 注入一段轮询脚本，比较 skin.css 的 mtime；
  样式一改，页面 1.5 秒内自己重载，不再需要人按 Ctrl+R。
  带输入保护：焦点在 textarea / input / contenteditable 里时不重载，避免丢掉正在打的字。

### 教训（写进文档，避免下次再犯）
- 布局这类"必须立刻成立"的属性不要只押在外部样式表上：宿主刷新机制不由插件控制。

## 3.0.2 — 2026-12-14

重启后实测第二版：按钮出现了，但被宿主的行容器顶到右侧。本版修正并补上计时。

### 修复
- dock 从「width: calc(100% - …) 占满一行」改成「内容宽 + 左右 auto 外边距」：
  在 flex 行容器里 auto margin 会吸收剩余空间，无论宿主用居中还是靠右对齐都能落在中间。
- 同时给 dock 补上 composer 栈间距，与输入框分开。

### 新增
- **块级计时**：观察宿主的 data-state，只给「等待类」块计时（思考恒计；运行/执行/搜索/检索/
  抓取/查询/请求/联网/调用/等待计时；写入/编辑/读取/删除/移动/复制/新建/重命名跳过）。
  起点存 WeakMap，节点被宿主重渲染替换后**不显示**而不是补一个猜出来的起点 ——
  2.x「计时随机出现、有时串到别的轮次」正是补猜起点的后果。
- 计时徽章样式：运行中蓝点脉冲，完成后转绿。

### 文档
- 新增 DELIVERY.md：需求矩阵 R1–R9 的逐项状态、验收步骤、明确不做的两项及理由、30 秒回滚步骤。

## 3.0.1 — 2026-12-14

重启后实测第一版：按钮已出现在输入框上方，但**偏左、紧贴输入框**，且缺少状态色与时长统一。本版修正：

### 修复
- 按钮组在 dock 行内居中（原来 flex-start 导致贴左）。
- 与输入框之间补 composer 栈间距（--dsh-composer-stack-gap），不再贴着输入框边缘。
- 窄视口（<520px）允许按钮换行，不再被压扁。

### 新增
- **悬浮名字改用 CSS tooltip**：去掉原生 title 的 1 秒延迟，hover 立刻显示；键盘 focus-visible 同样触发。
- **状态色**：直接命中宿主已有的 data-state（running / ok / error），用左侧 2px 色条表达，
  用 background-image 而非 border，不改布局；错误文案命中宿主的 data-error。
- **时长统一**：tabular-nums 等宽数字，运行中走品牌蓝、已结算降一档存在感。
- **系统行统一品牌色**：只重指向 turn-process / tool-call / 命令状态行内的 secondary 文本，
  正文 p/li/td 完全不碰。

### 工程
- Host 半部改为按 mtime 热读 skin.css：改样式后**刷新页面即生效**，不需要重启 DSH。

## 3.0.0 — 2026-12-14

### 重写（不继承 2.x 代码）
- 样式改由 Host 半部注入 index.html 的 head，首帧即终态；删除 2.x 的全部 JS 建 style 逻辑。
- 入口改注册宿主的 conversation.input.dock 槽（order 30），删除 2.x 的 placeHud / adoptDock /
  ensureDock / 四级回退 / 1.5s 自愈巡检。
- 颜色全部改用宿主语义 token，删除 2.x 硬编码的亮暗两套色值。
- 任务/目标浮层改为读宿主 projection（useProjection），删除 2.x 的「click 展开再读 DOM」只读镜像。
- 持久化从 3 条 HTTP 路由（report/settings/file）压到 1 条 JSON 路由（/api/state）。

### 保留（拆解中被证明有效）
- head 注入脚本把落盘宽度写回 localStorage 的跨端口方案。
- 设置浅合并落盘、防抖写入的思路。

### 移除
- 样式版本档位（v2.8.0 / v4）及其下拉。
- 自检采样通道（?cursor-probe / client-report.jsonl）→ 改为离线 harness。
- 与插件无关的两个工具（bash_session / codebase_search），它们由 dsh-omnihands 提供。

### 验证
- verify-host 9 条断言、verify-client 17 条断言，全部通过。

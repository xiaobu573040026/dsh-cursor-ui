# 🎨 DSH会话样式美化小布定制 · dsh-xiaobu-style 9.9.13
![版本](https://img.shields.io/badge/version-9.9.13-blue) ![asserts](https://img.shields.io/badge/asserts-619-green) ![license](https://img.shields.io/badge/license-MIT-green) ![runtime%20deps](https://img.shields.io/badge/runtime%20deps-0-brightgreen) ![gates](https://img.shields.io/badge/gates-20-orange)

> 🎯 把 DSH 的会话界面改成你看得惯的样子 —— 四套平台设计语言 + **220 项**可调设定，改完立刻生效，不用重启。
> 📦 纯注入插件：Host 侧分层合成 CSS 注入首帧，client 侧走宿主自己的槽位与锚点，零坐标计算、零运行时依赖。
> 🔗 装好后会话页出现齿轮入口；内部技术标识仍是 `dsh-cursor-ui`（包名 / 路由 / localStorage 前缀），改名不影响你已保存的设置。

---

## 📏 实测客户端版本

| 🧪 环境 | 📏 版本 | ✅ 实测程度 |
|---|---|---|
| DeepSeekRuntime | 0.3.0-rc.3 | 装载成功 / 20 套离线门禁 **619** 断言全绿 / jsdom 真跑浮层四条路径 |
| Windows 11 | 22631 | 本地开发与门禁全量实测 |
| DSH 桌面实例 9.9.0 | — | ⚠️ **未实测**：本轮受「不重启 DSH」约束，9.9.1 代码只经门禁验证，未在当前实例上装载跑过 |
| macOS / Linux | — | ❌ 未实测（CSS 走标准属性与宿主 token，理论可用） |

`package.json` 的 `engines` 是允许范围，不是实测范围；两者分开看。

## 📖 这是什么

DSH 官方界面是「一套通用深色」。这个插件把它改造成四种平台设计语言，并把样式拆成可单独开关的机制：

| 🖌 模板 | 观感基线 | 签名 |
|---|---|---|
| Cursor | 暖白 / 近黑，克制的中性灰阶 | 直角、细描边 |
| Codex | 等宽字主导、终端感 | 等宽 + 顶线 |
| Claude | 暖纸色、柔和 | 大圆角、暖底 |
| Gemini | 冷调渐变 | 渐变色板、圆角最大 |

四套模板不是四张配色表：全局皮肤（侧栏 / 标签页 / 浮层 / 控件）与会话样式（正文 / 代码块 / 气泡 / 输入框）分层实现，每层都有独立档位，因此可以「用 Claude 的外壳 + Cursor 的代码块」。

## ⚡ 30 秒看懂

1. 会话页右下角（或输入区上方）出现齿轮入口 → 打开面板；
2. 顶部「小布样式方案」一键切四套模板，或选「自定义」逐项微调；
3. 面板顶部的搜索框支持中英同义词（输入 `accent` 能找到「强调色」），**1-5 键**直接切方案；
4. 改完 1.5–3 秒内自动生效，不闪、不丢滚动位置；
5. 改乱了就点面板里的「恢复默认」，或看「已调整 N / 220 项」逐项退回。

## 🧰 能力面

| 🧩 能力块 | 📏 规模 | 说明 |
|---|---|---|
| 设置项 | **220** 键 | 分「全局皮肤 / 会话样式 / 会话机制 / 性能 / 高级 / 好玩与方案」六组 |
| 模板 | 4 套 + 自定义 | Cursor / Codex / Claude / Gemini，加 5 个一键方案（BUI 预设） |
| 样式模块 | 18 个文件 | 根 1（tokens）+ global 8 + conversation 9，按文件名前缀分层加载 |
| 独立机制 | 9 项 | 计时持久化 / 分组折叠记忆 / 主题轮播 / 时段切主题 / 思考流自动展开 / 过程组自动展开 / 工具状态 / 面板滚动记忆 / 节日彩蛋 |
| 数据可携带 | 3 通道 | 面板导出导入 JSON、方案文件带版本戳与未知键明细、剪贴板分享 |
| 门禁 | 20 套 / **619** 断言 | 结构、性能、设计、文档、主题、宿主契约全覆盖，任一红不发版 |
| localStorage 键 | 8 个前缀 | 全部 `dsh-cursor-ui:` 开头，可一键清 |

## 🛡 风险与可观测性

| 🚨 项 | 状态 | 说明 |
|---|---|---|
| 修改宿主文件 | ❌ 不会 | 不 patch asar、不改宿主配置，全部走注入 |
| 运行时第三方依赖 | ✅ 0 | `dependencies` 为空；react / jsdom 只在 devDependencies 供门禁用 |
| 网络出口 | ✅ 仅本机 | 只请求 `/dsh-cursor-ui/api/*`（同源 loopback），不外传任何内容 |
| 设置写入 | ✅ 白名单 | host 落盘前过滤未知字段，脚本只能写白名单内的键 |
| 出问题怎么撤 | ✅ 三条路 | 面板「皮肤开关」即时撤皮 / 卸载插件 / 删 `.state/skin.json` |
| 自检通道 | ✅ 内置 | 面板底部展示样式加载状态与真实选中器审计结果，不靠猜 |

## 🖥 使用

入口只有一个：会话页的齿轮按钮（注册进宿主 `conversation.input.overlay` 槽，用宿主锚点定位，所以不会跳位）。

- **面板顶部**：模板选择、方案一键覆盖、快速跳转 chip、搜索框
- **键盘**：`1-5` 切方案，`/` 聚焦搜索，`Esc` 关面板；搜索框有内容时 `Esc` 先清空再关（分级 Esc）；焦点离开搜索框后按任意字母自动回搜索框
- **浮层行为**：portal 到 body、fixed 定位、自动选向、视口钳制、Tab 焦点圈闭、关闭后焦点归还触发按钮
- **面板底部**：已调整项清单（逐项恢复 / 一键全部恢复）+ 当前版本戳 + 自检状态

## 📥 安装

```bash
# 1) 从 release 附件装（推荐，不依赖 npm 发布）
#    下载 dsh-cursor-ui-9.9.0.tgz（npm pack 产物），解压后指向 package 目录：
tar -xzf dsh-cursor-ui-9.9.0.tgz
dsh plugin --profile desktop add ./package

# 2) 源码装（开发态）
git clone https://github.com/xiaobu573040026/dsh-xiaobu-style.git
cd dsh-xiaobu-style
npm install            # 只装 devDependencies（jsdom/react，供门禁用）
node build/bundle-client.mjs   # 把 lib/client/*.js 拼成 lib/client.js
node verification/verify-all.mjs
dsh plugin --profile desktop add .
```

装完需要**重启 DSH 一次**让插件加载；此后所有样式改动都走热替换，不再需要重启。

## ⚙️ 配置

用户态配置全部在面板里改，落盘两处：

| 📄 位置 | 内容 | 说明 |
|---|---|---|
| `<插件目录>/.state/skin.json` | 220 项设置 | 权威值；面板打开时读它覆盖本地 |
| `localStorage` 8 个 `dsh-cursor-ui:*` 键 | 宽度 / 计时 / 折叠记忆 / 轮播 / 时段主题 / 滚动位置 / 节日 / 已调整历史 | 按 origin 隔离，重启后由注入脚本从 skin.json 回灌宽度类键 |

设置字段**只增不减**：旧文件缺字段由 merge 补齐，因此升级不需要迁移脚本。

## 🔁 迁移

- 从 7.x 升级：**无需迁移**，标识未变，设置直接沿用。
- 从 2.x（上一代插件线）升级：**不兼容**，2.x 的注入方式与存储结构不同，4.x 起重建；2.x 设置会被忽略，但不会损坏（各存各的键）。
- 跨机器搬迁：面板「导出方案」拿 JSON，新机「导入方案」，未知键会列明而不是静默丢弃。

## 它解决的三个根因

| 2.x 的做法 | 结果 | 4.x 的做法 |
|---|---|---|
| 运行后用 document.createElement('style') 注入 | 首帧是原生样式，之后才套皮，每页闪一下 | Host 把 assets/css 分层（根 1 + global 8 + conversation 9 = 18 个模块）+ skin-base.css 合成后注入 index.html 的 head（带 data-dcui-skin 标记），首帧即终态 |
| 自己算 rect、自己 splice 进 DOM、1.5s 巡检自愈 | 按钮跳位 / 跑到左下角 / 消失 | 注册进宿主的 conversation.input.overlay 槽，用宿主锚点定位，**零坐标计算** |
| 靠"改文件 → 请人重启"来更新样式 | 客户端没有刷新入口，迭代只能靠人 | client 每 1.5s 比对样式版本，**原地替换 style 内容**，不重载、不闪、不丢滚动位置 |

---

## 结构

拆成多个小文件，每个文件只管一件事。为什么这么细：单个文件超过 300 行之后，
改一处要读全文，出问题只能靠猜 —— 这一版之前就是这样，所以重构了。

    lib/index.js            36 行    只做组装：注入 + 路由，一眼看清调用顺序
    lib/host/paths.js                所有路径与常量（换布局只改这一个文件）
    lib/host/skin.js                 读样式（继承层 + 多文件组件层）与版本号
    lib/host/state.js                设置持久化与白名单
    lib/host/inject.js               head 注入内容构造（样式 + 宽度写回）
    lib/host/http.js                 裸 req/res 工具
    lib/host/routes.js               四条路由
    lib/client/*.js          18 个    源码：常量、宽度、存储、离屏、图标、浮层、
                                     原子控件、高级设置、设置、挂载、计时、热替换、几何、入口
    lib/client.js                    构建产物（勿手改），由 build/bundle-client.mjs 生成
    assets/css/00-tokens.css          共享契约（L1 tokens）
    assets/css/global/         8 个   全局皮肤：主题色板与 alias 覆盖、chip、popover、
                                     controls、list、clock、overlay、global-chrome（侧栏/标签页/焦点环/选区）
    assets/css/conversation/   9 个   会话样式：形状/排版与数值档位、content、
                                     theme-decor、host-content、compose、91-composer、
                                     92-status、93-timer、94-motion（文件名前缀即顺序）
    assets/skin-base.css             继承层：原插件 702 条规则，原样保留
    build/bundle-client.mjs          把 client 源码拼成单文件（loader 只收一个 factory）
    verification/                    十二套离线门禁与预览夹具
    .state/skin.json                 运行期设置（不进发布包）

改 client 源码后必须重新打包，否则改动不会进浏览器：

    node build/bundle-client.mjs

门禁 verify-structure 会检查产物与源码是否一致（bundle --check），忘记打包会被拦下。

Host 路由（全部 anonymous，页面 fetch 不带 Peer token）：

| 路由 | 用途 |
|---|---|
| /dsh-cursor-ui/api/rev | 所有样式文件 mtime 的最大值，client 用它判断要不要换 |
| /dsh-cursor-ui/api/skin | 样式全文（继承层 + 组件层），client 原地替换 style 内容 |
| /dsh-cursor-ui/api/diag | 页面用 img 上报几何，写 .state/diag.json（只用于诊断） |
| /dsh-cursor-ui/api/state | 设置读写（浅合并落盘） |

加载链：profile 的 dsh.profile.bundles → cordis.patch.yml 的 insert → dsh.client（platform: web）
→ client.js 执行 __ModuleLoader__.load → apply(ctx) 注册 overlay 项并启动计时与样式监听。

---

## 文档

| 文件 | 内容 |
|---|---|
| `research/CAPABILITIES.md` | 能力清单：设置项 / 行为机制 / 样式层 / 门禁（5.7.0） |
| `research/CHAT-UI-RESEARCH-2026-12.md` | 会话界面样式与交互行为调研（2026-12） |
| `research/PLATFORM-DESIGN.md` | 四平台会话界面设计语言 |
| `research/DOM-AUDIT.md` | DSH 会话界面 DOM 审计 |
| `research/CONVERSATION-DESIGN.md` | 会话层设计规范（5.2.0 草案） |
| `research/SKIN-KB.md` | 皮肤系统知识库 |
---

## 界面

浮在输入卡上方（宿主的 overlay 锚点），两枚按钮水平居中：

1. **任务与目标**（合并按钮）
   - 空态：「任务与目标」，不显示状态点
   - 有任务：清单图标 + 完成数/总数
   - 有目标：靶心图标 + 目标摘要
   - 点击展开浮层：目标全文 + 任务清单（灰=待办 蓝=进行中 绿=完成）
2. **界面设置**（齿轮）
   - 皮肤开关（只撤滚动条/选区剂量层，入口不会消失）
   - 省渲染（离屏行跳过渲染，默认关）
   - 密度：紧凑 / 标准 / 宽松
   - 圆角：小 / 中 / 大
   - 恢复默认

浮层：portal 到 body、fixed 定位、自动选向（上方不够就向下）、视口钳制、Esc 与点击外部关闭、关闭按钮。

---

## 计时

只给「等待类」块计时，判定依据是宿主自己的 data-state：

- 恒计时：思考块（turn-process）
- 计时：标题含 运行/执行/搜索/检索/抓取/查询/请求/联网/调用/等待
- 跳过：标题含 写入/编辑/读取/删除/移动/复制/新建/重命名

起点存 WeakMap。节点被宿主重渲染替换后**不显示**，而不是补一个猜出来的起点 ——
旧版「计时随机出现、有时串到别的轮次」正是补猜起点的后果。
运行中是蓝色脉冲徽章，读完冻结成绿色。

---

## 样式热替换（4.2.1 起为三条通道）

桌面客户端没有刷新入口，所以样式分三层投递，越靠前越"确定"，越靠后越"及时"：

| 通道 | 走什么 | 何时生效 | 代价 |
|---|---|---|---|
| **首帧** | Host 把样式注入 index.html 的 head | 页面打开那一刻 | 无 |
| **精确热替换** | client 每 1.5s `fetch /api/rev` 比对 mtime，变了就拉全文替换 style 内容 | 改样式后 1.5–3 秒 | 需要 `connect-src` 放行 |
| **兜底热替换** | `<link rel="stylesheet">` 每 30s 重载 | 精确通道连续失败 4 次后启用 | 需要 `style-src` 放行；每 30s 一次样式重算 |

三条通道都不重载页面 → 不闪、不丢滚动位置、不打断正在输入的草稿。

**如果三层全部失效**（宿主 CSP 同时拒掉 `connect-src` 与 `style-src`），样式就只能靠重启进入——
见 DELIVERY.md 的「Plan C」。这种情况不是插件能绕开的，是宿主的安全策略。

---

## 离屏让路（默认关）

面板里的「省渲染」：IntersectionObserver 用 2000px rootMargin 判定哪些行离视口足够远，
给它们打 data-dcui-far；CSS 只对这些行启用 content-visibility:auto +
contain-intrinsic-size:auto 320px。auto 关键字让浏览器记住真实高度，第二次滚到同一处不再重测。

默认关的原因：该属性在首次滚到未渲染区域时可能引起一次高度校正，而"滚动时突然跳一下"
正是旧版被投诉最多的问题。性能与稳定之间的这个交换，交给你在面板里决定。

---

## 设置持久化

DSH 每次重启端口都变，localStorage 按 origin 隔离，原生「记住宽度」会失效。做法：

1. 页面加载时 Host 在 head 注入脚本，把 .state/skin.json 里的宽度键写回 localStorage（先于 layout store 构造）
2. client 设置变更时 POST /api/state，Host 浅合并落盘
3. 面板打开时 GET 该接口取权威值覆盖本地

---

## 设计体系

见 [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md)：三条设计原则、色彩映射（含"brand-primary 其实是近黑"这个坑）、
节奏表、六个组件规范、状态五态、双主题策略、已知边界、变更纪律。
附录 A 的 token 表由脚本从 CSS 解析生成，不是手抄。

---

---

## 🛠 开发

```bash
node build/bundle-client.mjs      # 改完 lib/client/*.js 必须重建，否则产物与源码不一致（门禁会拦）
node build/gen-themes.mjs         # 重新生成四套模板的 token 块
node verification/verify-all.mjs  # 20 套门禁
node scripts/release.mjs          # 幂等发版：门禁 -> 附件 -> tag -> release
```

- 每个模块 **≤250 行**（含 CSS），超了必须拆，`verify-structure` 拦；
- 单文件只做一件事，改一处不用读全文；
- 样式纪律（`verify-perf`）：选择器 ≤160 字符、多值一律 `:is()`、禁通配符与 `:has()`、`!important` ≤10、颜色只走 token 不写裸 hex、动效不含布局属性。

## 🧪 测试现状

| 🧪 套件 | 📏 断言 | 管什么 |
|---|---:|---|
| verify-popover | 259 | 浮层开/关/Esc/点外 + 各设置项投影与开关存在 |
| verify-themes | 62 | 四模板完整性、差异性、优先级、v4 预设继承 |
| verify-client | 58 | client 源码行为（jsdom 真跑） |
| verify-workspace | 20 | 方案预设与 tab 分类 |
| verify-settings | 17 | 设置值 → DOM 属性 → CSS 链路完整（无死开关） |
| verify-clock | 16 | 计时判定与格式化 |
| verify-docs | 14 | 版本 / 项目名 / 键数 / 断言数四处文档与代码一致 |
| verify-structure | 15 | 模块数、行数上限、产物一致、死开关与预设引用审计 |
| verify-design | 15 | 文档 token 表 ↔ CSS 双向相等、章节完整 |
| verify-layout | 13 | 入口只依赖宿主锚点，无自算坐标 |
| 其余 7 套 | 106 | host 27 / runtime 9 / jump-dom 11 / recent-dom 9 / anchor 6 / perf 7 / share 5 / fallback 4 |
| **合计** | **619** | 全绿才允许发版 |

共 **619 条断言**（`node verification/verify-all.mjs` 一次跑完，任一红不许发布）。

门禁自身可证伪：新增的「文档键数一致」断言在注入错值时立刻变红（`claims=999,220 actual=220`），还原后变绿。

## ⚠️ 诚实缺口

| 🕳 缺口 | 程度 | 说明 |
|---|---|---|
| 9.9.0 未在真实 DSH 实例装载验证 | ❌ 未做 | 本轮受「不重启 DSH」约束，只跑离线门禁；重启后需人工确认四模板观感与 220 项逐项生效 |
| UI 截图缺失 | ❌ 未做 | 模板要求 `docs/screenshots/` 三处引用；需在装载状态下裁剪截图（会话列表 / 正文 / 输入框内容属隐私） |
| macOS / Linux 未实测 | ⚠️ 部分 | 只用标准属性与宿主 token，理论可用，但没跑过 |
| 值域交叉审计未进门禁 | ⚠️ 部分 | CSS 里 `[data-dcui-x="v"]` 的 v 是否投影真能产生的值——解析不全误报 319 条，方案已放弃 |
| 部分档位观感差异细微 | ⚠️ 部分 | 如「状态胶囊」muted 与默认只差透明度，辨识度需人眼确认 |

## 📄 许可

MIT — 见 [LICENSE](LICENSE)。可自由使用、修改、再分发，保留版权声明即可。

## 📅 版本与变更

- 完整变更清单见 [CHANGELOG.md](CHANGELOG.md)（Keep a Changelog 分类 + 每条四要素）；
- 每个版本都有 tag + release + 附件三件套，回退路径写在对应条目里；
- 本仓库历史已于 2026-12-18 重置：上一代 2.6x 线的 tag 与 release 已清除，其代码保留在本地 `work/dsh-cursor-ui-*.zip`；
- 设计决策与踩坑见 [DELIVERY.md](DELIVERY.md) 与 [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md)，宿主钩子覆盖矩阵见 [research/HOOK-COVERAGE.md](research/HOOK-COVERAGE.md)。

## 🧭 设计边界

- 不修改宿主任何文件，不 patch asar
- 不替换宿主的 Chat 节点渲染器
- 正文不碰字号（宿主有独立字号设置）
- 设置字段只增不减；旧文件缺字段由 merge 补齐
- 入口永不消失：projection 读失败时降级为静态按钮
- 粘贴多格式映射暂不做：宿主的附件行是 single slot，接管它要复刻拖放/删除/上传重试/上限提示全套行为

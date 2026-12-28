# FocusKeeper · 废物防沉迷

> 轻量的 Manifest V3 浏览器扩展：当标签页 URL 包含指定关键词时自动关闭该标签页，减少工作或学习时被摸鱼网站分散注意力。

## TL;DR

FocusKeeper 是一个用原生 JavaScript 编写的 Chromium 扩展，面向希望减少摸鱼网站干扰的个人用户。它把「全局开关 + 关键词列表」保存在 `chrome.storage.local`，在配置变化时立即扫描、并用每 30 秒触发一次的 `chrome.alarms` 闹钟持续扫描所有标签页，命中 URL 关键词即关闭对应标签页。整个项目只有 4 个源文件，没有第三方依赖、没有构建步骤，也不发起任何网络请求。

## 展示

![FocusKeeper 弹出面板：顶部是 FocusKeeper 标题与绿色启用开关，中间是带提示文字的关键词输入框和「添加」按钮，下方依次列出 bilibili、weibo、zhihu、douyin 四个关键词，每项右侧有红色 ✕ 删除按钮](docs/popup.png)

> 截图为真实界面：在 Microsoft Edge 159 的无头（headless）环境中以未打包方式加载本目录扩展后，通过 Chrome DevTools Protocol 以 344 px 视口宽、2x 像素比渲染 `popup.html` 并直接截取，图中关键词为演示数据，未做后期修改。

## 核心亮点

- **配置变化即时生效**：弹窗写入 `chrome.storage.local` 后，Service Worker 通过 `chrome.storage.onChanged` 立即执行一轮 `scanAllTabs()`，已打开的匹配标签页随即被关闭；删除关键词、重新开启开关也走同一条路径。
- **周期扫描兜底**：`chrome.alarms` 每 0.5 分钟触发名为 `scan` 的闹钟，重新扫描当前所有标签页，覆盖「配置没变、但后来新开了摸鱼页」的情况，不依赖常驻页面或 `setInterval`。
- **单一配置源，弹窗与后台解耦**：弹窗不直接调用后台逻辑，只读写 `chrome.storage.local` 的 `config`；后台订阅变更并每次重新读取配置。弹窗关闭或 Service Worker 被回收重启都不会丢失状态。
- **输入与渲染边界清晰**：关键词会去除首尾空白、按精确相等去重；渲染列表时用 `escapeHtml` 转义文本节点和 `data-keyword` 属性，关键词只作为文本显示，不参与 HTML 解析。
- **最小权限面与零依赖**：仅申请 `tabs`、`storage`、`alarms` 三个权限，没有 `host_permissions`、`content_scripts`、远程脚本或统计 SDK；4 个源文件即可直接加载运行。

## 技术栈

- **平台**：Chromium 扩展 Manifest V3（Chrome、Edge 等），自动化验证在 Microsoft Edge 159 上完成。
- **语言**：原生 JavaScript、HTML、CSS，无框架、无 TypeScript。
- **浏览器 API**：`chrome.tabs`（查询与关闭标签页）、`chrome.storage.local`（本地配置）、`chrome.alarms`（周期闹钟）、`action.default_popup`（弹窗入口）。
- **工程形态**：无 `package.json`、无构建产物；修改源码后在扩展管理页刷新即可；仓库内无既有测试套件。

## 架构与工作流程

```mermaid
flowchart TD
    UI["popup.html + popup.js<br/>开关、输入框、关键词列表"] -->|"读写"| STORE["chrome.storage.local<br/>键 config: enabled + keywords"]
    STORE -->|"storage.onChanged"| SCAN["background.js<br/>scanAllTabs()"]
    ALARM["chrome.alarms<br/>周期闹钟 scan，0.5 分钟"] -->|"onAlarm"| SCAN
    SCAN --> GATE{"enabled 为真且 keywords 非空？"}
    GATE -->|"否"| STOP["结束本轮扫描"]
    GATE -->|"是"| QUERY["chrome.tabs.query({})<br/>遍历浏览器返回的标签页"]
    QUERY --> SKIP{"无 URL 或属于受保护前缀？"}
    SKIP -->|"是"| KEPT["跳过，不处理"]
    SKIP -->|"否"| MATCH{"tab.url 是否包含任一关键词？<br/>大小写敏感的子串匹配"}
    MATCH -->|"否"| KEEP["保留标签页"]
    MATCH -->|"是"| CLOSE["chrome.tabs.remove(tab.id)<br/>关闭标签页（不可撤销）"]
```

两条触发路径汇入同一个 `scanAllTabs()`：用户修改配置时由 `storage.onChanged` 即时触发，其余时间由 `scan` 闹钟定时触发。弹窗与后台之间没有消息传递，`chrome.storage.local` 是唯一的数据契约。

## 快速开始

### 环境要求

- 支持 Manifest V3 的 Chromium 内核桌面浏览器（如 Chrome、Edge）。
- 不需要 Node.js、npm 或任何构建工具；仓库内存放的就是可直接加载的扩展文件。

### 加载扩展

1. 打开浏览器扩展管理页：Chrome 地址栏输入 `chrome://extensions`，Edge 输入 `edge://extensions`。
2. 开启页面中的「开发者模式」（Edge 界面为「开发人员模式」）。
3. 点击「加载已解压的扩展程序」（Edge 界面为「加载解压缩的扩展」），选择本仓库根目录 `focus-keeper`（其中包含 `manifest.json`）。
4. 仓库未提供图标资源，加载后扩展管理页与工具栏会显示浏览器默认图标；若工具栏中没有显示，可在扩展菜单（拼图图标）中把 FocusKeeper 固定出来。

### 打开面板

点击工具栏中的 FocusKeeper 图标，浏览器会打开 `manifest.json` 中 `action.default_popup` 指定的 `popup.html`。

### 开发调试

修改代码后，在扩展管理页找到 FocusKeeper 并点击刷新即可重新加载；点击扩展卡片上的 `service worker` 链接可打开后台控制台查看日志与报错，弹窗页面可右键「检查」调试。

## 使用指南

### 开关与关键词

1. 打开弹出面板后，顶部开关控制扩展是否启用，默认开启。
2. 关闭开关会写入 `enabled: false`，不会关闭任何标签页，已添加的关键词仍然保留；重新开启时会立即触发一轮扫描，把关闭期间积压的匹配标签页处理掉。
3. 在输入框中输入关键词（如 `weibo`），按 Enter 或点击「添加」。保存前会去掉首尾空白；若与已有词完全相等则不重复添加，此时输入框内容会保留。
4. 列表中的每个关键词右侧有 ✕ 按钮，点击即从配置中移除；没有批量清空或重命名功能，需要修改关键词时删除后重新添加即可。

### 匹配规则

| 项目 | 行为 |
| --- | --- |
| 匹配对象 | 标签页 URL（`tab.url`，包含协议、域名、路径和查询串）；不读取页面标题或正文 |
| 匹配方式 | 大小写敏感的子串匹配：`tab.url.includes(keyword)`；例如关键词 `bili` 能匹配 `bilibili.com`，但 `bilibili` 不匹配 `Bilibili` |
| 多个关键词 | 任意一个命中即关闭标签页；同一标签页命中后不再检查其余关键词 |
| 关闭方式 | `chrome.tabs.remove(tab.id)`，不弹确认框，也不提供撤销或恢复 |
| 内部页面 | `tab.url` 以受保护前缀开头、或 URL 为空时直接跳过 |

以下 `tab.url` 前缀不会被关闭：`chrome://`、`chrome-extension://`、`about:`、`edge://`、`brave://`。除此之外没有域名白名单、正则、通配符或按协议排除；受保护的只是这组前缀和缺失 URL 的标签页。

### 触发时机

| 事件 | 结果 |
| --- | --- |
| 添加或删除关键词、重新开启开关 | `chrome.storage.onChanged` 立即触发全量扫描，已打开的匹配标签页随即被关闭 |
| 关闭开关 | 写入 `enabled: false`；即时扫描与周期扫描都会直接返回，不关闭任何标签页 |
| 新打开或跳转到匹配 URL 的页面 | 不会立即关闭；在下一次 `scan` 闹钟触发时被关闭 |
| 浏览器重启 | 配置仍在 `chrome.storage.local`；Service Worker 启动时重新创建同名 `scan` 闹钟 |

周期设为 `0.5` 分钟（30 秒），受 `chrome.alarms` 最小周期限制，且实际触发时间可能被浏览器调度延后，因此「新开页面最晚 30 秒被关」只是理想上限，并非严格保证（参见 [Chrome 扩展 alarms 文档](https://developer.chrome.com/docs/extensions/reference/api/alarms)）。

## 隐私与权限

### 权限清单

| 权限 | 用途 | 代码中的实际使用 |
| --- | --- | --- |
| `tabs` | 读取标签页信息、关闭标签页 | 仅使用 `tab.id` 与 `tab.url`；未读取标题、图标、页面内容或历史记录 |
| `storage` | 保存用户配置 | 仅使用 `chrome.storage.local` 的 `config` 键（`enabled` 与 `keywords`）；未使用 `storage.sync` |
| `alarms` | 周期扫描 | 创建并监听每 0.5 分钟触发一次的 `scan` 闹钟 |

### 数据与网络

- **不联网**：源码中没有任何 `fetch`、XHR、WebSocket 或动态加载的远程脚本；`popup.html` 只加载本地的 `popup.js`，没有外部字体、CDN 图片或统计 SDK。
- **不读取页面内容**：没有 `content_scripts`，不向网页注入脚本，也不访问 DOM、表单或正文；扩展处理的对象只有标签页 `id` 和 `url`。
- **本地保存**：关键词与开关仅存于当前浏览器配置文件的 `chrome.storage.local`，不会被上传，也不会跨设备同步；移除扩展或清除扩展数据后即消失。
- **能力边界**：`tabs` 权限使扩展能读到所有标签页的完整 URL（含查询串），但代码只在内存里做子串比较，不记录、不导出、不上报。FocusKeeper 是自我约束工具，不是家长控制或安全防护产品，任何人都可以直接在弹窗里关闭开关。

## 工程设计与取舍

- **事件解耦与单一配置源**：弹窗只写 `chrome.storage.local`，后台只订阅 `storage.onChanged` 并每次重新读取 `config`；两者之间没有直接调用或消息通道。弹窗关闭后扫描逻辑照常运行，Service Worker 被回收重启也不会丢失状态。
- **即时响应与周期兜底的分工**：配置变更通过 `onChanged` 立即扫描，解决「已有标签页要快速处理」；`chrome.alarms` 负责发现配置变更之后新开或跳转的页面。当前没有 `tabs.onUpdated`、`tabs.onCreated` 监听，新页面要等下一次闹钟，这是以实时性换取后台逻辑的简单与低依赖。
- **无常驻状态，容忍缺省配置**：每次扫描都从存储读取配置，并以 `{ enabled: true, keywords: [], ...result.config }` 合并默认值；Service Worker 顶层重建同名闹钟，Chrome 对同名闹钟按替换处理，因此重启后定时扫描仍能恢复。存储为空或字段缺失时按「开启 + 无关键词」安全运行，不会误关页面。
- **渲染转义覆盖属性上下文**：`renderList` 用 `escapeHtml` 处理关键词后拼入 `innerHTML`，文本节点和 `data-keyword` 属性都经过转义，删除按钮回传的 `dataset.keyword` 由浏览器解码回原文再精确匹配。关键词不会被执行成脚本，也不会破坏列表结构。
- **克制的错误处理**：关闭标签页的 `chrome.tabs.remove` 包在 `try/catch` 中，以容忍「扫描到一半用户已手动关掉该标签页」的竞态；没有重试、错误日志或上报，排查问题需要查看 Service Worker 控制台。匹配 URL 缺失或受保护前缀直接跳过，未申请额外的主机权限，权限面保持在 `tabs`、`storage`、`alarms` 三项。
- **扫描成本模型**：每轮扫描做一次 `chrome.tabs.query`，再按关键词顺序做 `includes` 线性比较，单个标签页命中即跳出。开销随标签页数量和关键词数量线性增长，没有索引、缓存或增量更新；这套实现适合作为个人工具，却不是一个面向大规模标签管理的索引系统。

## 项目结构

```text
focus-keeper/
├── manifest.json      # Manifest V3 清单：权限、Service Worker、action.popup
├── background.js      # Service Worker：创建 scan 闹钟、订阅配置变化、扫描并关闭标签页
├── popup.html         # 弹出面板结构与内联样式（320 px 主体宽）
├── popup.js           # 弹出面板逻辑：读取/保存配置、渲染与转义、增删关键词
├── README.md          # 本文件
└── docs/
    └── popup.png      # 本地加载扩展后截取的真实 popup 页面
```

## 验证

### 已执行

- **静态检查**：`node --check background.js`、`node --check popup.js` 均通过；`manifest.json` 可被解析为合法 JSON。
- **端到端验证**：在 Microsoft Edge 159.0.4402.78（Chromium 内核，无头模式）中用 `--load-extension` 加载本目录扩展，通过 Chrome DevTools Protocol 操作真实 `popup.html`，并用本地 HTTP 测试页面驱动，共 30 项检查全部通过。测试脚本、临时用户数据目录和测试页面都在仓库外临时目录，未提交进版本库。

覆盖的行为与单次运行观测值（仅代表本次本地测试环境）：

- **初始状态与闹钟**：首次打开面板时开关默认开启、列表显示「暂无关键词」、`storage.local` 为空；`chrome.alarms` 中存在名为 `scan`、周期 `0.5` 分钟的闹钟。
- **匹配语义**：通过输入框 Enter 和「添加」按钮都能写入并渲染关键词；关键词 `bilibili` 不匹配路径含 `Bilibili` 的页面，添加 `Bilibili` 后才匹配；关键词会 trim 首尾空白，完全相等的重复词不会重复写入；只匹配 URL（含查询串 `?q=zhihu`），标题与正文包含关键词不触发关闭。
- **触发时序**：添加 `bilibili` 后，已打开的匹配标签页约 62 ms 内被关闭；此后新开的 `/safe-page?q=zhihu` 在 0.5 秒时仍存活，最终在下一轮闹钟触发时被关闭（本次打开到关闭约 24.4 秒）；开关关闭后 36 秒窗口内匹配标签页保持打开，重新开启后约 77 ms 关闭积压标签页。
- **边界与持久化**：`edge://version/` 与 `about:blank` 命中关键词但不被关闭；弹窗刷新、浏览器（同一用户数据目录）重启后，开关与 4 个演示关键词均从 `storage.local` 恢复；`storage.sync` 为空；重启后 `scan` 闹钟被重新创建。
- **安全与网络**：添加 HTML 注入型关键词 `<img src=x onerror="window.__xss=1">` 后仅作为文本显示，未注入 `<img>` 元素、未执行脚本，且可通过 ✕ 正常删除；CDP 网络监听在整个测试期间只捕获到 `popup.html`、`popup.js` 两个扩展本地请求，未出现任何 `http(s)://` 或 `ws(s)://` 请求。

### 未执行

- 未在品牌版 Chrome 的图形界面中手动安装并点击工具栏图标复测：本机 Chrome 159 在无头模式下不加载命令行 `--load-extension` 指定的未打包扩展（上游已收紧该开关），因此自动化测试改用仍支持该方式的 Edge 159；两者同为 Chromium 内核，但未在品牌版 Chrome 中单独跑一遍手动流程。
- 未在真实外网站点测试，全部端到端用例基于本地 HTTP 页面与浏览器内部页面；未逐一在 Chrome、Brave 等浏览器中验证 `chrome://`、`brave://` 前缀保护（代码中前缀列表已逐行核对）。
- 未测试多窗口、超大标签页数量下的性能、系统休眠或长时间挂起后闹钟的延迟，也未测试其他浏览器版本；仓库内没有可重复运行的测试套件。

## 已知限制与后续方向

### 已知限制

- **大小写敏感的子串匹配**：关键词与完整 URL 做 `includes` 比较，`bilibili` 不匹配 `Bilibili`，而 `bili` 又会匹配任何 URL 含该串的页面（包括查询串里的偶然出现）。没有正则、通配符、域名解析、大小写折叠，也没有误伤预览。
- **新开或跳转的页面不是实时关闭**：没有标签页创建/更新监听，新匹配页面要等下一轮 30 秒周期闹钟，且闹钟可能被浏览器延后；SPA 路由变化后的 URL 也同样等到下一轮扫描才处理。
- **关闭不可撤销**：`chrome.tabs.remove` 没有确认、撤销、历史记录、白名单或按时间段暂停；标签页关闭本身不可恢复，未保存的表单或页面状态可能丢失。
- **无防绕过设计**：关闭后用户可以重新打开页面，在下一轮扫描前继续访问；任何能打开浏览器的人都能在弹窗中关闭开关。它只提供轻量的自我提醒，不构成防火墙或强制管控。
- **配置仅本地有效**：只写入 `chrome.storage.local`，不跨设备同步、无导出/导入功能，换浏览器配置文件或清除扩展数据后配置丢失。
- **工程化配套较少**：未提供图标资源、没有打包发布流程或商店上架材料、没有仓库内自动化测试；未打包加载需要开启开发者模式。

### 可能的改进方向（尚未实现）

- 增加 `tabs.onCreated`、`tabs.onUpdated` 监听，把新开/跳转页面的响应从「下一个周期」缩短为接近即时，同时保留闹钟作为兜底。
- 提供域名白名单、临时暂停、生效时段、匹配模式开关（大小写不敏感/域名匹配），并在关闭标签页前给一次可配置的提示。
- 增加配置导入/导出或可选的跨设备同步，并补充可重复运行的自动化测试与图标资源。

# QA Acceptance Report — 2026-08-07

## 结论

公开页、匿名任务和登录态生产核心任务通过，当前免费版结论为 `QA_GO`。账户永久删除只检查入口，按 Owner 限制未执行。

## 环境

- OpenNext Cloudflare Worker 本地预览：`http://localhost:8787`
- Viewport：默认桌面 + 375×812
- 构建：Next.js production build、OpenNext build 均通过
- 静态检查：lint、`git diff --check`、data contract 解析、ShipSolo handoff validator 均通过
- 截图：`docs/screens/home-desktop.jpg`、`docs/screens/tracker-mobile-375.jpg`

## 真实任务

| 任务 | 结果 | 证据 |
|---|---|---|
| 首页 5 秒识别 What/Who/CTA | PASS | H1 与免费试算/登录同步口径可见 |
| 首页进入 Tracker | PASS | CTA 导航到 `/tracker` |
| 匿名试算 | PASS | MCQ 35/45、FRQ 12/18 → Composite 72%、Estimate 4 |
| 移动端 | PASS | 375px `scrollWidth=clientWidth=375`，保存入口可见 |
| 法律别名 | PASS | 两个旧路径均 308 到 canonical 页面 |
| sitemap | PASS | 11 个真实 URL，无登录/API/unsupported 页面 |
| unsupported subject | PASS | `noindex,follow` 且无 canonical 冒领 |
| 未登录 Account | PASS | 跳转 `/sign-in`，不再 404/500 |
| 未登录 API | PASS | `/api/me` → 401 JSON `UNAUTHENTICATED` |
| Billing off | PASS | subscribe → 503 JSON `FEATURE_DISABLED` |
| 控制台 | PASS | 无 error；仅本地开发 Key/Plausible localhost 警告 |

## 登录态生产 E2E

| 检查 | 结果 | 证据 |
|---|---|---|
| Google OAuth 登录 | PASS | `simidas2017@gmail.com`；首页显示 Tracker、Account 与用户菜单 |
| D1 创建 | PASS | AP Lang 35/45 + 12/18 → 72%、Estimate 4、Target 4；云端计数 1/10 |
| 刷新持久化 | PASS | reload 后记录、Target 4、72% 和 QA notes 仍存在 |
| CSV | PASS | 实际下载 7 列、2 行的 `ap-score-tracker-records.csv` |
| Account | PASS | 邮箱、Free、使用量和永久删除入口正确 |
| QA 记录清理 | PASS | 按唯一 ID 和 QA notes 精确删除 1 条；D1 复核数量为 0 |
| 账户永久删除 | NOT RUN | 仅检查入口，遵守 Owner 禁止执行限制 |
| Console | PASS | 登录态页面 error 日志为 0 |
| 原始 network 事件抓取 | PARTIAL | CDP 采集无响应并已停止；保存、刷新、Account 与 D1 结果证明关键请求成功 |

## 2026-08-10 返修复验

| 检查 | 结果 | 证据 |
|---|---|---|
| Free 限额代码级边界 | PASS | 实际调用 helper：同一科 9 条允许、10 条拒绝新增、另一科仍允许；每科上限为 10 |
| JSON 导出代码级内容 | PASS | `application/json` Blob round-trip 解析成功，文件名为 `ap-score-tracker-records.json` |
| Free 第 10/11 条生产登录态边界 | PARTIAL | 本轮浏览器扩展多次超时，未执行新的生产保存；既有生产证据仅到 1/10 |
| JSON 生产浏览器实际下载 | PARTIAL | 本轮无前台登录态，未取得新的实际下载文件；CSV 的既有生产下载证据仍有效 |
| Plausible 生产事件面板 | PARTIAL | 源码仍配置 `Practice Test Saved`，但生产面板没有新证据 |
| GitHub Actions Node.js 20 警告 | PASS | 最新 run `31386539113` 的 checkout、Node setup、构建、Cloudflare 部署全部通过；日志无 Node.js 20 提示，仅有独立的 npm 依赖弃用提示 |

## 未测试 / 上线后观测

- GSC/Bing 收录提交：保持 `setup_required`，本轮未登录、未提交、未伪报。
- 生产登录态 Free 第 10/11 条边界、JSON 实际下载、Plausible 事件面板：继续作为上线后观测/人工复验项。

## 风险

- P0：无已知本地公开页 P0。
- P1：无已知当前免费版 P1。
- P2：暂无完整自动化 E2E；缺生产 Free 限额边界、JSON 实际下载、Plausible/GSC/Bing 证据。限额和 JSON 代码级专项复验已通过。

## Owner 限制

- 已允许提交、推送 main 与生产部署。
- 不允许未经单独确认执行账户永久删除、公开发帖或付费推广。
- GSC/Bing 尚无真实提交证据，保持 `setup_required`。

## 生产冒烟 — 2026-08-07

| 检查 | 结果 |
|---|---|
| Home、Tracker、Privacy、Terms | PASS，200 |
| 5 个支持科目、2 篇博客 | PASS，200 |
| robots、sitemap、OG image | PASS，200 |
| canonical、WebApplication/FAQ schema、OG | PASS |
| Privacy/Terms 旧别名 | PASS，308 |
| unsupported subject | PASS，200 + noindex |
| 未登录 Account | PASS，307 到 `/sign-in` |
| 未登录 `/api/me` | PASS，401 JSON |
| 浏览器 console/network | Console PASS；关键请求由 UI/D1 结果验证，原始 CDP network 抓取 PARTIAL |
| 登录态 D1/CSV/Account | PASS；专用 QA 记录已清理，账户永久删除未执行 |

部署版本：`2e73e179-b986-414a-b179-9803295a9094`。

[QA_GO]

## 2026-12-13 Tracker 本地回归（未发布）

历史 `QA_GO` 仅覆盖此前生产版。本轮按前端、后端及学生站 QA 清单分别记录构建指标、数据库测试与用户操作，未连接生产账户。

| 项目 | 结果 | 验证方式 |
|---|---|---|
| 首屏 JS | PASS | 同环境 `npm run build`，30/30 静态页面生成。Tracker 路由 115 → 9.43 kB，First Load JS 268 → 163 kB（-39.2%），首页保持 161 kB。已保存记录需要图表时再下载图表代码；未测线上加载时间。 |
| 科目入口 | PASS | 解析构建 HTML，5 个已支持科目页各有 2 个入口携带正确科目 ID，5 个科目页与 Tracker 的 canonical 未变。 |
| 数据与限额 | PASS | Node 22.17.1 `npm test` 共 23 项。内存 SQLite 执行真实 migration 和记录 SQL，使用 D1 接口模拟层；9 条时双写仅 1 条成功，第 11 条返回 403，软删除释放额度，用户及科目隔离，数据库失败返回 500。覆盖无效请求和备份字段。 |
| 浏览器操作 | PASS（本地） | 隔离 Chrome 加载 Tracker 组件与构建 CSS，模拟 Clerk 与 API。375/1440 px 无横向溢出；Biology 预选、同页登录保留草稿、切换账号清空草稿、加载失败阻止保存与导出、重试、调整目标不重置滑块、图表绘制通过。 |
| 文件与异常 | PASS（本地） | 实际下载 `ap-score-tracker-records.json` 并解析比对全部记录。无效或超限备份零写入，导入至 10 后删除回 9。模拟部分删除成功 8/9、部分导入成功 1/3，页面数量匹配，无额外 `/api/me` 请求。逐条导入遇网络故障时可能部分完成。 |
| 静态检查 | PASS | `npm run lint`、测试脚本 ESLint、`tsc --noEmit`、`git diff --check`、data contract 解析。 |
| Cloudflare 打包 | BLOCKED | `opennextjs-cloudflare build` 在版本检查处退出，Next.js 15.5.18 不满足本地 OpenNext 支持要求，见 B-07。未生成可发布结论。 |

生产 Clerk/D1 限额与下载、Plausible 面板及 GSC/Bing 均未复验，未执行任何生产写入。

## 2026-12-20 本地 Worker 复验

- B-07 本地解除。Next.js 15.5.31、React 18.3.1、OpenNext Cloudflare 1.21.2、Wrangler 4.172.1。仅开发模式初始化 Cloudflare 本地绑定，避免构建时出现 `SQLITE_BUSY_RECOVERY`。未采用隔离试验中的 Next.js 16 / React 19。
- Node 22.17.1 下 `npm ci --dry-run --ignore-scripts`、`npm test`（23/23）、`npm run lint`、测试文件 ESLint、`tsc --noEmit`、`git diff --check` 通过。未运行 GitHub Actions。保留 next lint 弃用提示和 Wrangler 兼容日期提示。
- `opennextjs-cloudflare build` 通过，30/30 静态页面，生成 `.open-next/worker.js`。最终路由体积 9.68 kB，Tracker 首屏 JS 163 kB，首页 161 kB。
- `wrangler dev --local` 无 Clerk 隔离副本与项目同版源码、相同依赖解析。Chrome 从 Biology 点击进入 60 分制 MCQ，填写 54 分、备注和 71% 滑块后切换 AP Lang，确认独立默认值，再切回确认输入恢复。375、768、1440 px 视口无水平溢出。
- 启用 Clerk 的最终本机 Worker，普通 HTTP 请求访问首页、Tracker、五个支持科目页、robots 与 sitemap 均为 200。法律别名 308，匿名 `/api/me`、`/api/records`、`/api/targets` 均为 401 UNAUTHENTICATED。浏览器文档请求触发 Clerk 307 handshake，隔离测试禁止跳转外站，此部分为 PARTIAL。
- 无生产写入。真实登录、生产 D1、线上 JSON 下载及生产部署均未复验。

## 2026-12-21 生产复验 — a78cc70

- 发布前：Node 22 下 23/23 测试、lint、类型和差异检查通过。独立复验未发现 P0/P1 阻塞。生产 D1 无待执行迁移。
- [Actions 50709124983](https://github.com/Simidas/apscoretracker/actions/runs/50709124983) 成功，Worker `3ebe95bb-cb0d-4384-8ca7-59c88c5fe68a` 占 100%。Tracker 路由 9.68 kB、首屏 JS 163 kB。部署前后脚本由 `page-082780fb6bd6892e.js` 变为 `page-d319e471fb181829.js`。
- 23 个只读 HTTP 检查通过。11 个 sitemap 页面均为 200 且 canonical 正确，首页 schema、OG 与分析脚本存在，robots 指向 sitemap，Chemistry 为 noindex，法律别名 308，未知页 404。Tracker 原有标题为 h2，仍缺 h1（P2）。
- 匿名 `/account` 307 到 `/sign-in`；`/api/me`、`/api/records` 和 `/api/targets` 均为 401 UNAUTHENTICATED。五科页面 10 个预选链接均生效。
- [生产 Chrome 截图](screens/tracker-production-2026-12-21.png)：375 px 触控点击 Biology 进入 60 分制 MCQ，填写示例分数、备注和 71% 主题值，切换 AP Lang 后草稿隔离，切回 Biology 正确恢复。375/768/1440 px 无横向溢出，测试期间页面异常、控制台错误和站内 HTTP 失败数均为 0。
- 匿名流程 PASS，真实登录态 PARTIAL。已有浏览器会话连接超时，隔离 Chrome 为游客。未向生产账户写入记录，未验证生产限额边界、JSON 文件和 Plausible 面板。GSC/Bing 未提交。

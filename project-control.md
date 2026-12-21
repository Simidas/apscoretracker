# Project Control Board

项目：apscoretracker
域名：apscoretracker.com（已注册、生产可访问）
目标市场：US / English
站点类型：教育工具站
商业化：当前免费；Pro/Stripe 延后
当前模式：automation_factory
当前状态：LIVE
最后更新：2026-12-21

## 2026-12-21 Tracker 生产发布（LIVE）

- Weldon 已确认本轮提交、推送、部署与线上复验。发布提交 `a78cc70be98bdeb199dbeeb3706853616d524727`，分支 `main`，推送后本地 HEAD 与 origin/main 一致，记录验收结果前工作树干净。
- [Actions 50709124983](https://github.com/Simidas/apscoretracker/actions/runs/50709124983) 安装、构建、部署成功。Cloudflare 版本 `3ebe95bb-cb0d-4384-8ca7-59c88c5fe68a` 承接 100% 流量，已与 Actions 日志交叉验证。B-07 已解除。
- 部署 URL https://apscoretracker.simidas2017.workers.dev ，生产 URL https://apscoretracker.com 。生产公开路由、科目预选、匿名移动交互和 API 鉴权通过；详见 `docs/qa-report.md`。D1 无待应用迁移，未修改生产业务数据。
- 登录态 QA 为 PARTIAL。真实账户第 10/11 条和 JSON 下载、Plausible 事件面板待复验。GSC/Bing 仍为 setup_required，未提交。以下内容为历史记录。

## 2026-12-20 构建恢复与草稿隔离（本地，未发布）

- B-07 本地已解决。保留 React 18 和 Next.js 15，使用 Next.js 15.5.31、OpenNext Cloudflare 1.21.2、Wrangler 4.172.1。开发环境以外不启动本地 D1 模拟器。未关闭版本检查。
- 计分器按科目保留当前页面的分数、备注与知识点草稿。最终构建 Tracker 首屏 JS 为 163 kB，30 个静态页面生成，Worker 打包通过。
- 23 项测试、lint、类型检查、依赖锁预检通过。无 Clerk 本地 Worker 的科目切换与 3 种视口通过。启用 Clerk 的本地 Worker 匿名 API 均为 401，浏览器触发外部握手，登录态未复验。
- 未提交、推送、部署或改写生产数据。下一步需确认发布范围，并在真实登录环境复验。下方记录均为历史进度。

## 2026-12-13 Tracker 优化（仅本地，未发布）

- 历史 LIVE 记录不变。下次发布受 B-07 阻塞，OpenNext 1.19.11 在打包开始前拒绝 Next.js 15.5.18。未绕过检查，未执行部署。
- 图表按需加载，Next 构建报告的 Tracker 首屏 JS 从 268 kB 降到 163 kB。五个支持的科目页可直达对应计分器。保存、删除和导入后不再额外查询账户。
- Free 限额检查与写入合并为一条 SQL。Node 22 本地测试 23/23 PASS；隔离 Chrome 使用模拟会话和 API 验证 JSON 实际下载、导入、重试与切换账号。详见 `docs/qa-report.md`。
- 未验证生产 Clerk/D1 第 10/11 条与 JSON 下载，GSC/Bing、Plausible 状态不变。后文部署和验收结果为历史记录。

## Owner 只需要处理

- [x] 已确认运营主体为 Weldon（个人开发者），联系邮箱为 `weldonz2026@gmail.com`。
- [x] 已在 `apscoretracker.com` 使用 `simidas2017@gmail.com` 完成前台 Google 登录和生产 QA。
- [x] 已允许提交、推送 main 与生产部署。
- [ ] 若要开放 Pro，另行确认 Stripe 产品、税务、退款和生产发布。
- [ ] GSC/Bing 收录提交及任何公开外链发布前确认。

## 当前事实

- GitHub `main` 与生产部署历史存在，当前代码进入返修验证。
- Cloudflare D1 migration 已应用，无待执行 migration。
- Clerk/D1 免费云同步已实现。
- `BILLING_ENABLED=false`；Stripe 不属于当前免费版 Launch Gate。
- sitemap、canonical、schema、法律别名、登录跳转已进入本轮返修。
- GSC/Bing 提交与公开推广未获授权，不在本轮自动执行。
- 账户永久删除仅检查入口与确认机制，不实际执行。
- 实现提交 `8d8f8f49c5f2a14ccffc5911b0141a8baee4e913` 已推送 `main`。
- GitHub Actions run `31140215434`：首次因仓库 Cloudflare Token 失效失败；更新 Secret 后重跑 OpenNext 构建与 Cloudflare 部署均 PASS。
- 使用项目现有 OpenNext 部署命令安全回退成功；Worker version `2e73e179-b986-414a-b179-9803295a9094`。
- 部署 URL：`https://apscoretracker.simidas2017.workers.dev`；生产 URL：`https://apscoretracker.com`。

## 阶段摘要

- done：Research、PRD 基线、Data Contract、核心 Backend、核心 Frontend。
- running：上线后数据观察。
- waiting：GSC/Bing、Plausible 真实事件证据、Data Review。
- blocked：无当前免费版上线阻塞；GSC/Bing 为 `setup_required`。
- done：Compliance Owner Review、登录态 QA、提交/推送、生产部署、公开页生产冒烟。

## 本轮验证证据

- 2026-08-07 `npm run lint`：PASS，无 warnings/errors。
- 2026-08-07 `npm run build`：PASS，30 routes。
- 2026-08-07 `npx opennextjs-cloudflare build`：PASS，Worker bundle 已生成。
- `git diff --check`、data contract JSON 解析、ShipSolo handoff validator：PASS。
- QA 截图已按真实 JPEG 格式改名为 `.jpg` 并更新文档引用。
- 生产公开页：Home、Tracker、Privacy、Terms、5 个支持科目、2 篇博客、robots、sitemap、OG 均为 200。
- 生产 SEO：canonical、schema、OG PASS；法律别名 308；unsupported subject noindex。
- 生产匿名鉴权：`/account` → `/sign-in`；`/api/me` → JSON 401。
- 生产 Google OAuth 登录成功；首页显示 Tracker、Account 和用户菜单，Account 返回 `simidas2017@gmail.com`。
- D1 E2E：创建专用 AP Lang 记录（35/45、12/18、72%、Estimate 4、Target 4），刷新后仍存在；随后精确删除该 QA 记录并复核数量为 0。
- CSV 实际下载成功：`ap-score-tracker-records.csv` 为 7 列、2 行（表头 + 1 条 QA 记录）。
- Account 页面显示 Free、使用量和永久删除入口；未执行账户永久删除。
- 登录态页面 console error 为 0；CDP 原始 network 事件采集无响应，但保存、读取、Account 和 D1 结果均提供了请求成功证据。
- 375×812：无横向滚动。
- 匿名试算：35/45 + 12/18 → 72% / Estimate 4。
- `/api/me` 未登录：401 JSON。
- Billing disabled：503 JSON `FEATURE_DISABLED`。

## 2026-08-10 返修复验

- `.github/workflows/deploy.yml` 已将 `actions/checkout`、`actions/setup-node` 升级到 v6，`cloudflare/wrangler-action` 升级到 v4；Node.js 22、部署命令、分支和 Secrets 未改变。最新 Actions run `31386539113` 的构建和部署全部 PASS，日志未出现 Node.js 20 弃用提示；Worker version `9a30440e-ef00-4662-b861-39e2d0d338b0`。日志中的 npm 依赖弃用提示与 Actions runtime 无关。
- Free 限额本地边界复验：同一科 9 条允许、10 条拒绝新增、另一科仍允许；结果符合每科 10 条服务端规则。尚无新的生产登录态第 10/11 条证据。
- JSON 导出代码级复验：`application/json` Blob 可解析回原记录，文件名为 `ap-score-tracker-records.json`；生产浏览器实际下载尚未复测。
- Plausible 源码仍配置 `Practice Test Saved` 事件；生产面板证据未取得，保持 `PARTIAL`，不以脚本加载成功替代面板证据。
- 浏览器扩展在本轮进入生产 Tracker/读取 Plausible 面板时多次超时，未执行生产保存、删除、下载或外部提交动作。

事实源：本文件 + `stage-status.md` + `kanban-plan.md` + `blocked-log.md`。

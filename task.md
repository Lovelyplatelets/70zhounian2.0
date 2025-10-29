# “七十年主题公交”活动 · **MVP 分步开发计划**（按执行顺序：小程序 → 云函数 → Admin）

> 计划基于我们已确认的架构与数据流（扫码打卡 → 人工审核 → 发放票根 → 7/17/70 合成 → 券码核销），并与目录结构、接口与约束一致（统一 `api` 云函数、同用户×同线路×同日一张、贪心合成优先级 L3→L2→L1）。本计划面向工程 LLM（一次只执行一个任务），每个任务**专注一个问题**、**有明确开始与结束**、**可独立验收**。

---

## 约定与执行说明

* **命名**：`MP-*`（MiniProgram）、`BE-*`（Backend/Cloud Functions）、`AD-*`（Admin/H5）。
* **模式**：小程序阶段默认启用 **Mock 模式**，确保前端可先行完成与验收；在 `BE-12` 切换为 **Live 模式** 联调。
* **接口前缀**：`/api/*`（统一云函数 HTTP 入口）。
* **判定**：每任务均含「开始条件」与「结束/验收标准」。

---

## 一、MiniProgram（MVP）——原生小程序（WXML/WXSS/TS）

### MP-01 | 项目脚手架与页面路由搭建

**目标**：创建项目基础结构与 4 个页面（首页/打卡/兑换/个人中心）路由与 TabBar。
**开始条件**：微信开发者工具可用；新空仓库或分支。
**步骤**：

1. 创建小程序项目，新增目录与文件（见架构 `miniprogram/` 结构）。
2. 在 `app.json` 注册 4 个页面，配置 TabBar 与页面路径。
3. 为每个页面放置占位 WXML/WXSS/TS（仅渲染页面名）。
   **结束/验收**：真机/模拟器可切换 4 个页面且无报错；代码通过构建。 

---

### MP-02 | 配置中心与 Mock/Live 开关

**目标**：建立 `config/index.ts`，提供 `API_BASE_URL`、`ACTIVITY_ID`、`MODE=mock|live`。
**开始条件**：`MP-01` 完成。
**步骤**：

1. 新建 `config/index.ts` 导出配置对象；
2. 在 `services/http.ts` 读取配置，打印启动时模式日志；
3. 创建 `services/api.ts` 空壳（仅声明方法名）。
   **结束/验收**：切换 `MODE` 会影响控制台日志与请求前缀（尚未真实发起）。 

---

### MP-03 | HTTP 封装（含 Mock 适配器）

**目标**：统一请求封装与错误处理，并在 `MODE=mock` 时从本地 `mocks/*.json`/函数返回数据。
**开始条件**：`MP-02` 完成。
**步骤**：

1. `services/http.ts` 实现 `request({url,method,data,headers})`；
2. `mocks/` 目录提供 `progress.json`、`vouchers.json`、`checkins.json`；
3. 若 `MODE=mock`，则 `request` 读取本地数据/延时 300ms 模拟网络；
4. 统一弹出错误 Toast。
   **结束/验收**：调用 `request('/progress')` 在 mock 模式返回本地数据；Live 模式请求将报域名未配置（预期）。 

---

### MP-04 | 登录态与 Token 本地缓存（Mock）

**目标**：实现 `services/auth.ts`：`login()` 返回 `{token,user}`，Mock 下写入本地缓存。
**开始条件**：`MP-03` 完成。
**步骤**：

1. `auth.ts` 暴露：`ensureLogin()`（若无 token 则 `wx.login`→mock token）、`getToken()`；
2. 在 `app.ts` 的 `onLaunch` 调用 `ensureLogin()`；
3. 在 `services/http.ts` 将 token 写入 `Authorization`。
   **结束/验收**：首次进入小程序后本地存在 token 且后续请求携带。 

---

### MP-05 | 去打卡页：扫码与二维码 Payload 解析（本地校验）

**目标**：实现 `pages/checkin/` 的扫码按钮与 payload 解析（`activityId|lineId|checkpointId|ts|nonce|sign` 的结构校验）。
**开始条件**：`MP-04` 完成。
**步骤**：

1. `utils/qrcode.ts`：解析并做**基本格式校验**（不校验签名，仅提示格式/过期）。
2. UI：扫码成功显示解析结果与“选择照片”按钮。
   **结束/验收**：用示例字符串/二维码可解析字段并提示过期/格式错误。 

---

### MP-06 | 选择/压缩/预览图片（本地）

**目标**：完成相机/相册选择、压缩、EXIF 读取与预览。
**开始条件**：`MP-05` 完成。
**步骤**：

1. `utils/image.ts` 实现压缩（宽度上限与质量阈值）；
2. 选择完成后在打卡页展示缩略图与大小、可删除重选。
   **结束/验收**：选择大图后生成压缩图（体积降低），可预览/删除。 

---

### MP-07 | 提交打卡（Mock：生成本地 checkin 记录）

**目标**：点击提交后创建本地“打卡记录”，状态 `submitted`。
**开始条件**：`MP-06` 完成。
**步骤**：

1. 在 `services/api.ts` 添加 `submitCheckin(checkpointId, mediaLocalPath)`（mock 返回 `checkinId`）；
2. `store/checkin.ts` 写入最近一次记录，并在页面顶部展示“最近打卡”。
   **结束/验收**：提交后出现一条 `submitted` 记录并可在“最近打卡”看到。 

---

### MP-08 | 首页与兑换页：进度与票根（Mock 数据渲染）

**目标**：渲染“我的票根/进度/兑换按钮态”和兑换记录（mock）。
**开始条件**：`MP-07` 完成。
**步骤**：

1. `services/api.ts` 增加 `getProgress()`、`getVouchers()`；
2. `pages/index/` 与 `pages/redeem/` 拉取并渲染：`distinctThemes`、`totalTickets`、`L1/L2/L3`；
3. “立即兑换”按钮仅在满足条件时高亮（由 mock 字段控制）。
   **结束/验收**：两页面按 mock 数据正确显示进度与兑换记录。 

---

### MP-09 | 合成兑换券（Mock：本地状态更新）

**目标**：点击“立即兑换”调用 `synthesize()`（mock），返回新增 `vouchers` 并更新页面。
**开始条件**：`MP-08` 完成。
**步骤**：

1. `services/api.ts` 新增 `synthesize()`；mock 内部依据当前 mock 票根数返回 L1 券；
2. 更新兑换记录列表。
   **结束/验收**：点击后可出现一张新券（L1），进度相应变化。 

---

### MP-10 | 个人中心与规则页（静态文案 + 统计拉取）

**目标**：渲染统计与活动规则文案；统计从 `getProgress()` 取。
**开始条件**：`MP-09` 完成。
**步骤**：

1. `pages/profile/` 读取 `GET /progress` 的 mock 数据；
2. 规则文案从 `config/index.ts` 载入并渲染。
   **结束/验收**：页面显示统计与规则，无空白/溢出。 

---

### MP-11 | Debug 面板（切换 Mock/Live 与种子数据）

**目标**：新增隐藏入口（如多击 Logo）进入 Debug 面板：切换 Mock/Live、重置本地缓存、注入种子数据。
**开始条件**：`MP-10` 完成。
**步骤**：

1. 新建 `pages/debug/`，仅开发版可见；
2. 提供清缓存按钮与注入演示数据按钮。
   **结束/验收**：能切换模式（仍默认 Mock），能快速重置演示状态。 

> 至此，小程序 **MVP（Mock）** 功能闭环可演示：扫码→上传→提交→进度→合成（模拟）。后续在 `BE-12` 切换为 **Live** 对接真实后端。

---

## 二、Backend（CloudBase 云函数 · Node.js/TS）

### BE-01 | 云环境与 `api` 云函数初始化

**目标**：创建 TCB 环境与 `cloud/functions/api` 函数（HTTP 触发），暴露 `/healthz`。
**开始条件**：拥有 TCB 控制台权限；小程序 `MODE=mock` 不依赖此任务。
**步骤**：

1. 初始化 `api`（Koa/tcb-router），实现 `GET /healthz` 返回 `{ok:true}`；
2. 配置函数环境变量：`ACTIVITY_ID`、`SIGN_SECRET`、`TOKEN_SECRET` 等；
3. 绑定合法 HTTPS 域名。
   **结束/验收**：浏览器/`curl` 访问 `.../healthz` 得到 `{ok:true}`。 

---

### BE-02 | 数据库集合与索引初始化脚本

**目标**：创建 `users/lines/checkpoints/checkins/media/audit_tasks/tickets/series/vouchers/rewards_inventory/ops_logs` 集合与索引。
**开始条件**：`BE-01` 完成。
**步骤**：

1. 在 `cloud/functions/api/lib/db.ts` 封装 DB 连接；
2. 提供 `scripts/init-db.ts` 执行建表与索引；
3. 导入 7 条 `lines` 与若干 `checkpoints`（种子）。
   **结束/验收**：控制台能看到集合与索引；查询 7 条 `lines` 成功。 

---

### BE-03 | `POST /auth/login`（支持 DEV_BYPASS）

**目标**：完成用户登录：`wxCode → openid`（支持 `DEV_BYPASS_LOGIN` 时跳过），签发短期 Token。
**开始条件**：`BE-01` 完成。
**步骤**：

1. 接收 `{code}`，若 `DEV_BYPASS_LOGIN=true` 则生成 `openid=mock_{uuid}`；
2. `users` 表 upsert 并返回 `{token, user}`；
   **结束/验收**：`curl` 发起请求返回 token；DB 中有用户记录。 

---

### BE-04 | `POST /qrcode/resolve`（签名与时间窗校验）

**目标**：按 `activityId|lineId|checkpointId|ts|nonce|sign` 校验签名、活动与时间窗。
**开始条件**：`BE-02` 完成。
**步骤**：

1. 实现 HMAC-SHA256 校验（密钥 `SIGN_SECRET`）；
2. 校验 `ts` 在 5 分钟内有效，`nonce` 防重放（写入短期集合/缓存）；
3. 返回 `{lineId, checkpointId}`。
   **结束/验收**：构造正确 payload 返回 200；签名/超时/复用返回 4xx。 

---

### BE-05 | 上传签名 `GET /upload/presign`（COS 直传）

**目标**：返回直传所需参数（或 TCB 上传凭证），限制图片类型/大小。
**开始条件**：`BE-01` 完成。
**步骤**：

1. 生成 COS 预签名或返回 TCB 上传凭证；
2. 返回 `{url, fields or credentials, key}`；
   **结束/验收**：通过 Postman 可直传一张图片到 COS，并获得 `key`。 

---

### BE-06 | `POST /checkin/submit`（创建打卡记录）

**目标**：创建 `checkins(submitted)` 与 `media` 记录。
**开始条件**：`BE-05` 完成。
**步骤**：

1. 校验 `checkpointId` 合法；
2. 写入 `checkins`（`status=submitted`）、`media`（保存 COS key）；
3. 返回 `{checkinId,status}`。
   **结束/验收**：`curl` 提交后 DB 出现对应记录。 

---

### BE-07 | `POST /audit/:checkinId/pass|reject`（人工审核）

**目标**：后台审核接口，产生 `audit_tasks` 记录。
**开始条件**：`BE-06` 完成。
**步骤**：

1. 校验操作者角色（后续 Admin 登录将使用）；
2. 写入 `audit_tasks`，并在 **通过** 时发布内部事件（触发发票根）；
   **结束/验收**：对某 `checkinId` 调 `pass`/`reject`，状态与任务记录正确。 

---

### BE-08 | 发放票根（幂等：同用户×同线路×同日一张）

**目标**：审核通过后创建 `tickets(active)`，并更新 `users.stats`；重复提交不重复发。
**开始条件**：`BE-07` 完成。
**步骤**：

1. 以 `userId+lineId+day` 建唯一约束/幂等检查；
2. 创建 `tickets(active)`，并记录来源 `checkinId`；
3. 返回最新进度摘要。
   **结束/验收**：同日同线路多次审核通过仅发 1 张；DB 记录正确。 

---

### BE-09 | `POST /voucher/synthesize`（引擎 v1：仅 L1）

**目标**：基于当前票根，生成**初级（L1）**兑换券；显式消耗参与票根/系列。
**开始条件**：`BE-08` 完成。
**步骤**：

1. 实现最小打包：7 个不同 `lineId` → 1 套 → 生成 L1 券；
2. 写入 `vouchers(created)`，`voucher.payload` 记录来源；
   **结束/验收**：准备 7 张不同主题票根后调用，返回新 L1 券并可在 DB 查到。 

---

### BE-10 | `GET /progress` 与 `GET /vouchers`

**目标**：提供前端所需进度摘要与券列表。
**开始条件**：`BE-09` 完成。
**步骤**：

1. `GET /progress` 返回 `{distinctThemes,totalTickets,seriesCount,L1,L2,L3}`；
2. `GET /vouchers` 返回列表（分页）。
   **结束/验收**：`curl` 可获取正确汇总与列表。 

---

### BE-11 | 核销接口（两阶段）

**目标**：实现 `POST /redeem/verify` 与 `POST /redeem/confirm`（锁券→核销），更新库存。
**开始条件**：`BE-09` 完成。
**步骤**：

1. `verify` 校验券存在/有效/未用/库存充足，置 `locked`；
2. `confirm` 原子更新为 `redeemed` 并扣减 `rewards_inventory`；
   **结束/验收**：对有效券能成功核销；对已过期/已用返回明确错误码。 

---

### BE-12 | 小程序切换 Live（去 Mock）

**目标**：将前端 `services/api.ts` 与后端真实接口连通，完成端到端闭环。
**开始条件**：`BE-03~BE-11` 全部完成；`MP-11` 存在 Debug 面板。
**步骤**：

1. 在小程序 `config/index.ts` 切换 `MODE=live`，配置 `API_BASE_URL`；
2. 将 `submitCheckin/getProgress/getVouchers/synthesize` 等方法改为真实请求；
3. 实际走通：扫码 → 上传（`/upload/presign`）→ 提交 → 后台审核（等 `AD-02`）→ 发票根 → 合成 L1 → 核销（等 `AD-03`）。
   **结束/验收**：除后台人工环节外，小程序端所有接口 2xx，数据展示与变更正确。 

> 注：完整贪心合成（L3/L2）与库存高级逻辑可在迭代中扩展，不阻塞 MVP。

---

## 三、Admin（H5 · Vue3/Vite）——审核台与核销台（MVP）

### AD-01 | Admin 项目脚手架与登录

**目标**：创建 `admin/` 工程，完成登录页与路由守卫（角色：审核员/核销员）。
**开始条件**：`BE-03` 已提供 `/auth/login`（后台可复用或单独 `adminLogin`）。
**步骤**：

1. 初始化 Vue3 + Vite + Element Plus；
2. 新建 `pages/login/`、`router/guards.ts`；
3. 登录后保存后台 JWT 到 `localStorage`，所有请求携带。
   **结束/验收**：可进入首页并被守卫控制访问权限。 

---

### AD-02 | 审核工作台（队列与详情）

**目标**：实现提交照片的审核——查看、放大、通过/拒绝（调用 `BE-07`）。
**开始条件**：`AD-01`、`BE-06/07` 完成。
**步骤**：

1. 列表：查询 `checkins(status=submitted)`，支持分页；
2. 详情抽屉：显示 COS 图片（使用临时签名 URL）；
3. 按钮：**通过**→ 调 `pass`；**拒绝**→ 调 `reject`（含原因）。
   **结束/验收**：选取一条 submitted 记录，点击通过，DB 出现票根（`BE-08`），队列数量减少。 

---

### AD-03 | 核销台（扫码/手输 → 校验与确认）

**目标**：核销员页面完成券校验与确认（调用 `BE-11`）。
**开始条件**：`AD-01`、`BE-11` 完成。
**步骤**：

1. 输入框或摄像头扫码获取 `voucherCode`；
2. `verify` 返回详情后展示等级、有效期、状态与门店；
3. 点击“确认核销”→ 调 `confirm`，成功后展示结果与可复制编号。
   **结束/验收**：对新生成的 L1 券可成功核销；对已核销券有明确错误提示。 

---

### AD-04 | 基础导出（CSV）

**目标**：提供券列表/核销记录导出 CSV，便于运营侧对账。
**开始条件**：`AD-03` 完成。
**步骤**：

1. `GET /vouchers?status&dateRange`；
2. 前端将结果转 CSV 下载，或后端提供导出端点。
   **结束/验收**：导出的 CSV 可在 Excel 打开，列含：`code,level,status,userId,redeemedAt,redeemedBy`。 

---

## 四、端到端验证任务（可选但强烈建议）

### E2E-01 | 从扫码到核销的最短路径演练

**目标**：以最少步骤走通**真实**链路。
**开始条件**：`BE-12`、`AD-02/03` 完成。
**步骤**：

1. 生成一张有效二维码（`lineId=1, checkpointId=X`）；
2. 小程序扫码→上传→提交；
3. Admin 审核通过；
4. 小程序“立即兑换”（L1）→ 展示券码；
5. Admin 核销台输入券码→核销成功。
   **结束/验收**：各环节日志正常，数据库状态与页面显示一致。 

---

## 五、任务检查清单（每个任务通用）

* **开始条件**：前置任务已完成；环境变量/域名/密钥就绪。
* **实现范围**：只解决本任务问题，不引入额外功能。
* **日志**：至少记录 `request_id`、`userId/openid`、关键状态与错误。
* **错误码**：对用户可见错误使用明确文案（如“券已过期/已核销/库存不足”）。
* **结束/验收**：包含**可重复**的验证步骤（真机/模拟器/curl/浏览器）。

---

## 六、对齐架构与规则的关键点（实施时请遵守）

* **统一入口**：所有后端 API 走单一 `api` 云函数（HTTP 触发）。
* **幂等与约束**：同用户×同线路×同日只发 1 张票根；券核销两阶段；`voucher.code` 唯一。
* **合成策略**：MVP 仅实现 **L1**；后续可按架构扩展 L2/L3 贪心算法。
* **安全**：二维码签名 + 时间窗 + nonce 防重放；COS 只存 key，访问用临时签名。
* **目录结构**：严格遵循既定 `miniprogram/`、`cloud/functions/api/`、`admin/` 结构与职责边界。

---

### 结尾

以上任务单 **从小程序到后端再到 Admin** 严格按可实施顺序排列，每个任务都是**独立可测试单元**。你可以将这些任务逐条投喂给工程 LLM（codex）执行与提交，我可基于每次提交的产物继续给出**下一步的验收反馈与迭代建议**。

### 目前清单里的 BE / AD 任务都已完成，后续可以进入统一部署阶段。建议步骤：

后端云函数部署

在 cloud/functions/api 执行 npm install → npm run build。
在 TCB 控制台创建 api 云函数并上传 dist/ 与依赖，开启 HTTP 触发器。
配置环境变量：ACTIVITY_ID、SIGN_SECRET、TOKEN_SECRET、TOKEN_TTL、DEV_BYPASS_LOGIN、WECHAT_APP_ID、WECHAT_SECRET、UPLOAD_PREFIX 等。
数据库与存储

使用 npm run init:db（需具备管理员凭证）统一初始化集合/索引及种子数据。你先前要求“TCB 数据库我最后统一建立、切换 Live 时再执行”，我已记着，部署前记得完成这一步。
COS 中配置与 UPLOAD_PREFIX 一致的目录权限。
Admin 前端

在 admin/ 运行 npm install → npm run build 或 npm run dev。
将构建产物部署到你偏好的静态托管（TCB 静态托管或公司内部服务器）。
登录账号需要在 users 集合中配置 roles（如 auditor、redeemer）以匹配路由守卫。
小程序联调（仍保持 Mock 模式）

后续准备切换到 Live 时，只需在 miniprogram/config/index.ts 更新 mode 与 apiBaseUrl。

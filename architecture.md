# “七十年主题公交”活动小程序 · 极简可落地架构设计（CloudBase）

> **设计目标**：在**腾讯云 CloudBase（TCB）**上一体化落地“扫码打卡 → 照片上传 → 人工审核 → 发放电子票根 → 合成兑换券 → 线下核销”的闭环；优先**简单易实现与部署**，满足公司内部使用与四个页面原型（首页/打卡/兑换/个人中心）。整体思路延续你之前文档中的流程与数据抽象，并在权限划分、兑换引擎与目录结构上进一步**收敛和优化**。

---

## 0. 与你版本的**优化点**（TL;DR）

* **收敛后台**：后台仅保留 3 个核心页——**审核台、核销台、配置台**（线路/打卡点/库存），其他统计先用导出 + CloudBase 控制台替代，减少前期开发面。
* **统一服务入口**：单一云函数 `api`（HTTP 触发），用轻量路由（tcb-router/koa）承载全部 API，降低部署与网关配置复杂度。
* **兑换引擎默认“贪心打包”**：同一用户单线程/互斥执行，**优先高等级（70→17→7）**，并显式**消耗**参与票根/套装，彻底避免重复使用。
* **防刷与幂等**：对 **同用户×同线路×同日**发票根加幂等约束；扫码 payload 加签+时间窗；核销两阶段（lock→redeem）原子化。
* **最少依赖**：内容安全机审改为**可选**；必须项只留**人工审核**与日志留痕，适配内部活动轻量诉求。

---

## 1) 总体架构

```
[微信小程序] --HTTPS--> [CloudBase 云函数 api(HTTP)]
                     ├─ 读写 --> [CloudBase 云数据库]
                     ├─ 上传签名/回调 --> [云存储(COS)]
                     └─ (可选)内容安全机审 --> [安审服务]
[Admin Web(H5)] --HTTPS--> [api] --RBAC--> 审核/核销/配置
[线下核销点] 扫码或手输券码 --> [api] 原子核销
```

* **小程序端**：原生小程序（WXML/WXSS/TypeScript），内置页面：**首页/打卡/兑换/个人中心**；扫码、拍照上传、进度与兑换记录展示。
* **后端**：TCB 云函数（Node.js + TypeScript）+ 云数据库（Mongo 兼容）+ COS；同一函数暴露 REST 风格接口。
* **后台（Admin H5）**：Vue3 + Vite + Element Plus，托管在 TCB 静态托管。仅三页：**审核台、核销台、配置台**。

---

## 2) **文件与文件夹结构**（含作用）

### 2.1 小程序（原生 + TypeScript）

```txt
miniprogram/
  ├─ app.ts / app.json / app.wxss
  ├─ project.config.json
  ├─ config/
  │   └─ index.ts                # 环境/活动ID/接口根路径
  ├─ pages/
  │   ├─ index/                  # 首页：我的票根、统计、进度
  │   │   ├─ index.wxml / index.ts / index.wxss
  │   ├─ checkin/                # 去打卡：扫码、拍照上传、最近打卡
  │   │   ├─ checkin.wxml / checkin.ts / checkin.wxss
  │   ├─ redeem/                 # 去兑换：三档奖励、可兑换按钮、兑换记录
  │   │   ├─ redeem.wxml / redeem.ts / redeem.wxss
  │   └─ profile/                # 个人中心：统计、规则、设置
  │       ├─ profile.wxml / profile.ts / profile.wxss
  ├─ components/
  │   ├─ ticket-card/            # 票根卡片
  │   ├─ progress-bar/           # 进度条
  │   └─ checkin-item/           # 最近打卡项
  ├─ services/
  │   ├─ http.ts                 # wx.request/签名/错误统一处理
  │   ├─ api.ts                  # API 封装：checkin/voucher/redeem...
  │   └─ auth.ts                 # wx.login → token
  ├─ store/
  │   ├─ user.ts                 # 用户态/订阅开关
  │   ├─ tickets.ts              # 票根与进度缓存
  │   └─ checkin.ts              # 上传状态（临时）
  ├─ utils/
  │   ├─ qrcode.ts               # 二维码payload解析/签名校验
  │   ├─ image.ts                # 压缩/EXIF
  │   └─ time.ts
  └─ assets/                     # 票根皮肤、图标
```

> **作用**：小程序只做**采集/展示/触达**，所有权益判断、合成与核销均在服务端；页面原型与字段映射沿用你先前的原型文档。

---

### 2.2 后台管理端（Vue3 + Vite）

```txt
admin/
  ├─ src/
  │  ├─ main.ts
  │  ├─ router/guards.ts          # 角色路由守卫
  │  ├─ pages/
  │  │   ├─ audit/                # 审核台：队列、详情、通过/拒绝
  │  │   ├─ redeem/               # 核销台：输入券码/摄像头扫码
  │  │   └─ ops/                  # 配置台：线路/打卡点/库存/票根皮肤
  │  ├─ components/               # 审核面板、图片查看
  │  ├─ services/                 # API SDK（同域）
  │  └─ store/                    # 用户信息/权限
  └─ vite.config.ts
```

> **作用**：仅保留运营必需功能（审核/核销/配置），其余报表类需求用**导出 CSV** + CloudBase 控制台临时替代，缩短交付路径。

---

### 2.3 云函数/后端（TCB）

```txt
cloud/
  ├─ functions/
  │  └─ api/
  │      ├─ index.ts              # HTTP入口（tcb-router/koa）
  │      ├─ controllers/
  │      │   ├─ auth.ts           # 登录/会话/后台JWT
  │      │   ├─ qrcode.ts         # 打卡点解析/签名校验/频控
  │      │   ├─ checkin.ts        # 提交/查询/最近打卡
  │      │   ├─ audit.ts          # 审核通过/拒绝（人工）
  │      │   ├─ ticket.ts         # 发放/查询（幂等）
  │      │   ├─ voucher.ts        # 合成/列表/详情
  │      │   ├─ redeem.ts         # 核销(verify/confirm)
  │      │   └─ ops.ts            # 线路/打卡点/库存/皮肤配置
  │      ├─ lib/
  │      │   ├─ db.ts             # DB 访问与事务
  │      │   ├─ cos.ts            # COS 预签名/回调
  │      │   ├─ sec.ts            # (可选)内容安全封装
  │      │   └─ engine.ts         # 兑换引擎（贪心打包）
  │      └─ typings.d.ts
  └─ config/
      └─ env.json                 # 环境变量/活动配置
```

> **作用**：统一 API 入口；`engine.ts` 保持纯函数、可单测；通过 DB 事务/锁保障兑换与核销幂等。

---

## 3) **每个部分的作用**（按角色/端）

| 部分       | 主要职责                                       | 关键交互/特性                                                  |
| -------- | ------------------------------------------ | -------------------------------------------------------- |
| 小程序端     | 扫码解析 → 拍照/上传 → 等审核 → 收集票根 → 合成券 → 展示兑换记录   | `wx.scanCode`、`wx.chooseMedia`、COS 直传、订阅消息提示、**同线路同日一张** |
| 云函数 API  | 身份鉴权、二维码校验、上传签名、审核工作流、发票根、**贪心合成**、库存管理、核销 | 单用户互斥锁；发券/核销事务；码制与签名                                     |
| 云数据库     | 用户/线路/打卡点/打卡记录/审核任务/票根/套装/券/库存/日志          | 核心状态来源；关键索引保证查询与约束                                       |
| COS      | 图片原图与缩略图；票根皮肤/合成图                          | 仅存 **key**；访问用临时签名                                       |
| Admin H5 | 审核队列、核销工作台、运营配置                            | 后台 JWT（角色：审核/核销/运营/管理员）                                  |

> 数据口径与流程与先前文档一致：**扫码打卡 → 审核发放票根 → 贪心打包套装 → 合成兑换券（7/17/70） → 线下核销**。

---

## 4) **状态存储位置**

| 状态/数据                    | 存储位置                     | 说明                                         |
| ------------------------ | ------------------------ | ------------------------------------------ |
| 会话（openid/unionid/token） | DB（users）+ 客户端本地缓存       | 客户端仅短期存 token                              |
| 打卡提交/审核状态                | DB（checkins/audit_tasks） | 状态机：submitted → queued → approved/rejected |
| 图片                       | COS（原图/缩略）               | 仅存 key；回显走临时签名                             |
| 票根（tickets）              | DB                       | `active/locked/consumed`                   |
| 套装（series）               | DB                       | 整套封装 7 张不同主题                               |
| 兑换券（vouchers）            | DB                       | `created/locked/redeemed/expired`          |
| 库存（rewards_inventory）    | DB                       | `stock/reserved/redeemed`                  |
| 操作日志                     | DB（ops_logs）             | 审核/核销/回滚留痕                                 |

> 与你先前定义保持一致，仅将**可选机审**从“必需”降级为“增强项”。

---

## 5) **服务之间如何连接**（含安全）

1. **鉴权**

   * 小程序：`wx.login` → 后端换取 `openid`，签发短期 token；所有 API 带 token。
   * 后台：管理员扫码登录/账号密码 + MFA → 后端签发后台 JWT（含角色）。
2. **二维码防伪**

   * `payload = activityId|lineId|checkpointId|ts|nonce|sign`，服务端校验签名+时间窗。
3. **上传与回调**

   * 小程序拿**预签名 URL**直传 COS；上传成功回写 `media`；（可选）触发机审；入 `audit_tasks` 队列。
4. **审核→发票根**

   * 审核台点击“通过”→ 创建 `tickets(active)`；幂等约束**同用户×同线路×同日**仅一张。
5. **合成引擎**

   * 触发点：新票根入账 / 用户手动“立即兑换”；**单用户互斥锁** + 事务；优先 L3→L2→L1。
6. **核销**

   * 核销台扫描/输入券码：校验 `created`&有效期&库存 → `lock → decrementStock → redeemed` 原子化。

---

## 6) 数据模型与索引（精简版）

> Mongo 风格；`[]` 为建议索引。

* **users**：`_id`，`openid[unique]`，`unionid`，`phone`，`stats{totalTickets,distinctThemes,streakDays}`
* **lines**：`_id`，`code[unique] (1..7)`，`name`，`themeName`，`ticketSkinUrl`
* **checkpoints**：`_id`，`lineId[index]`，`name`，`qrcodeId[unique]`，`active`
* **checkins**：`_id`，`userId[index]`，`checkpointId`，`lineId`，`status[index] (submitted|approved|rejected)`，`createdAt[index]`
* **media**：`_id`，`checkinId`，`cosKeyOriginal`，`cosKeyThumb`
* **audit_tasks**：`_id`，`checkinId`，`result(pass|reject)`，`auditedAt`
* **tickets**：`_id`，`userId[index]`，`lineId`，`fromCheckin`，`status(index)`，`issuedAt`
* **series**：`_id`，`userId[index]`，`ticketIds[7]`，`status(index)`，`sealedAt`
* **vouchers**：`_id`，`userId[index]`，`level(L1/L2/L3)[index]`，`code[unique]`，`status(index)`，`validTo[index]`
* **rewards_inventory**：`_id`，`level`，`sku`，`stock`，`reserved`，`redeemed`，`location`
* **ops_logs**：操作留痕

**关键约束**：

* **日配额**：`tickets` 写入前校验 `userId+lineId+date` 不重复。
* **合成可追溯**：`vouchers.payload = seriesId/ticketIds`，便于回滚。

---

## 7) 核心流程（时序简表）

**A. 打卡 → 审核 → 发票根**

1. 扫码：校验 payload 与时间窗 → 返回 `lineId/checkpointId`。
2. 上传：拿预签名直传 COS → `POST /checkin/submit` 建立 `checkins(submitted)`。
3. 审核：审核台**人工通过/拒绝** → 通过则 `tickets(active)`；触发合成引擎。

**B. 合成兑换券**（见 §8）

* 触发后按“套装优先、等级优先”消耗，生成 L3/L2/L1。

**C. 核销**

* 用户出示券码/二维码 → 核销台校验并原子核销，更新库存与记录。

---

## 8) 兑换引擎（规则与伪代码）

**规则重申**

* **初级 L1**：集齐**7 张不同主题**（1 套）。
* **中级 L2**：**2 套（14） + 任意 3 张** = 17 张。
* **高级 L3**：**10 套** = 70 张。
* **确定性策略**：先打包套装，再按 **L3→L2→L1** 顺序贪心消耗；所用票根/套装标记 **consumed/locked**。

```ts
// 以 userId 为粒度加互斥锁，单事务内执行
function synthesizeVouchers(userId: string) {
  const buckets = groupByLine(findActiveTickets(userId));
  let series = 0, loose = 0;

  // 1) 贪心打包成套
  while (canFormFullSet(buckets)) {
    const used = pick7Distinct(buckets);
    createSeries(userId, used); markTickets(used, 'locked'); series++;
  }
  loose = countLoose(buckets);

  // 2) 优先高等级
  while (series >= 10) { consumeSeries(userId, 10); createVoucher(userId, 'L3'); series -= 10; }
  while (series >= 2 && loose >= 3) { consumeSeries(userId, 2); consumeLoose(userId, 3); createVoucher(userId, 'L2'); series -= 2; loose -= 3; }
  while (series >= 1) { consumeSeries(userId, 1); createVoucher(userId, 'L1'); series -= 1; }
}
```

> **并发/幂等**：以“用户维度锁”防双击/并发；`voucher.code` 唯一；事务失败重试安全。

---

## 9) API 简表（REST over Cloud Functions）

* `POST /auth/login`（小程序 code）→ `{token,user}`
* `POST /qrcode/resolve` `{payload}` → `{lineId,checkpointId,nonceValid}`
* `GET /upload/presign` → `{url,fields}`（COS 直传）
* `POST /checkin/submit` `{checkpointId, mediaKey}` → `{checkinId,status}`
* `POST /audit/:checkinId/pass|reject`（后台）
* `POST /voucher/synthesize` → `{newVouchers:[...]}`
* `GET /progress` → `{distinctThemes,totalTickets,seriesCount,L1,L2,L3}`
* `GET /vouchers` / `GET /tickets?summary`
* `POST /redeem/verify` `{code}` → `{ok,detail}`
* `POST /redeem/confirm` `{code}` → `{redeemedAt,operator}`
* `GET/POST /ops/*`（线路/打卡点/库存/票根皮肤）

> 域名白名单与 HTTPS 强制；所有写操作需 token/JWT。

---

## 10) 部署与配置（CloudBase）

1. **环境**：创建 `dev/stage/prod` 三套 TCB 环境；设置 `env.json`（`ACTIVITY_ID`、有效期、同线路同日上限、签名密钥）。
2. **函数**：一键部署 `cloud/functions/api`；开启 HTTP 触发；绑定安全域名给小程序与 Admin。
3. **静态托管**：`admin/` 编译后上传；配置 404/路由回退。
4. **小程序**：配置合法域名 → 上传体验版 → 发布。
5. **数据初始化**：写入 7 条线路、打卡点与库存（按 L1/L2/L3 SKU）。

---

## 11) 运行保障（最小集合）

* **索引与限流**：对高频查询建复合索引；同用户/打卡点冷却与 QPS 限制。
* **日志与审计**：审核/核销保留操作者、时间、前后状态；支持导出。
* **通知**：审核通过/发券成功/核销成功支持订阅消息（可选）。
* **回滚策略**：若审核回收违规样本，按 `voucher.payload` 回滚票根/套装/券并记审计。

---

### 附：**四要点一览**（按你的要求）

#### ✔ 文件与文件夹结构

见 **§2**：分别给出 `miniprogram/`、`admin/`、`cloud/` 的目录树与关键文件。

#### ✔ 每个部分的作用

见 **§3** 表格，按端与角色拆解职责与特性。

#### ✔ 状态存储位置

见 **§4** 表格，明确哪些进 DB、哪些进 COS/本地缓存。

#### ✔ 服务之间如何连接

见 **§5**（鉴权/签名/上传/审核/合成/核销）与 **§1** 架构图，强调互斥锁和事务。

---

> 如需，我可以在此架构基础上补充：**数据表初始化脚本**、**兑换引擎单测样例**、以及**后台审核台的最小组件清单**，便于直接排期开发与验收。

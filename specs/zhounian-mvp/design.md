# 技术方案

## 1. 架构概览
- **前端（MiniProgram）**：原生小程序 + TypeScript，使用 `config/index.ts` 控制 `mode=mock|live` 和 `apiBaseUrl`。`services/http.ts` 封装请求，`services/api.ts` 对应 REST 端点，`store/*` 做轻量本地缓存。组件与样式严格参照原型，UI 状态以 Mock 数据驱动。
- **后端（CloudBase 云函数）**：单一云函数 `cloud/functions/api`，Node.js + TypeScript + tcb-router。HTTP 触发器挂载 `/api/*`，所有子路由（auth、qrcode、upload、checkin、audit、synthesize、voucher、redeem、ops）共用中间件（日志、鉴权、异常处理）。使用 CloudBase DB（`checkins`、`tickets`、`series`、`vouchers`、`rewards_inventory` 等）和 COS（原图/缩略图）。
- **Admin（Vue3 + Vite）**：H5 审核台/核销台/配置台。`src/services/http.ts` 复用 token 机制，`router/guards.ts` 根据角色控制访问。UI 组件基于 Element Plus，实现列表、抽屉、表单和扫码输入。
- **安全**：微信登录 -> 后端换 `openid` -> 颁发 token（JWT/HMAC）。二维码 payload 签名校验 + 时间窗 + nonce。COS 访问使用临时签名 URL，不直接暴露 key。

## 2. 数据与状态
| 集合              | 关键字段                                                                                  | 说明                                                         |
| ----------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `users`           | `_id(openid)`、`nickName`、`roles`                                                        | 小程序与后台通用，管理员依赖 `roles=[auditor|redeemer|ops]` |
| `checkins`        | `_id`、`userId`、`lineId`、`checkpointId`、`mediaKey`、`status(submitted|passed|rejected)`| 打卡记录，审核台读取                                         |
| `tickets`         | `_id`、`userId`、`lineId`、`issuedAt`、`status(active|consumed|locked)`                    | 审核通过后写入；合成引擎消耗                                 |
| `series`          | `_id`、`userId`、`ticketIds[]`、`status`                                                   | 每套 7 张不同主题的封装                                      |
| `vouchers`        | `_id`、`userId`、`level(L1)`、`code`、`status(issued|locked|redeemed)`、`payload`         | MVP 仅实现 L1，预留 L2/L3 策略                               |
| `rewards_inventory`| `_id`、`level`、`stock`、`reserved`、`redeemed`                                           | 核销时扣减                                                   |
| `ops_logs`        | `_id`、`operator`、`action`、`payload`                                                    | 记录后台敏感操作                                             |

缓存：小程序 `store/` 保存 token、票根列表、最近打卡；Admin 使用 Pinia/自定义 store 保存登录信息。

## 3. 核心流程
1. **登录**：小程序 `wx.login -> POST /auth/login`；Admin 走 `/auth/adminLogin`（账号密码或短信），后端返回 token + 角色。`services/http` 自动附带 `Authorization`.
2. **扫码打卡**：`wx.scanCode` 得到 payload -> `utils/qrcode.parse()` 做格式校验（Mock 不验签） -> 获取上传签名 -> COS 直传 -> `POST /checkin/submit` -> `checkins(submitted)` -> 审核队列。
3. **审核通过**：Admin 审核台调用 `/audit/:id/pass` -> 云函数写入 `tickets` 并触发 `synthesizeVouchers`（单用户互斥锁 + 事务），生成 L1 券写入 `vouchers`。
4. **兑换展示**：小程序 `getProgress`、`getVouchers` 读取统计与券码，渲染原型中的进度条、兑换记录。
5. **核销**：Admin 核销台 `verify` -> 返回券详情与库存信息 -> `confirm` 更新券状态、库存和 `ops_logs`。
6. **配置**：配置台调用 `/ops/*`（线路、打卡点、库存），并记录操作日志。

## 4. 技术细节
- **HTTP 层**：tcb-router 注册多模块路由；统一 `asyncHandler`；错误抛 `AppError(code,message)`，前端按 code 显示友好提示。
- **鉴权**：基于 token 中的 `role` 控制 `audit`、`redeem`, `ops` 等路由；小程序端只允许用户角色。
- **Mock 模式**：`config.MODE=mock` 时，小程序 `services/http` 返回本地 `mocks/*.json`；Admin 可提供 `mockServices` 兼容页面开发；云函数提供 `DEV_BYPASS_LOGIN=true` 以便本地联调。
- **合成算法**：实现 `engine/synthesizer.ts`，流程参考 architecture.md §8（贪心组合）。MVP 仅产出 L1：每 7 张不同线路组成一套，直接生成 L1 券；预留 TODO。
- **上传处理**：`GET /upload/presign` 返回 COS 表单字段；小程序上传成功后再 `POST /checkin/submit`，避免重复记录。
- **日志**：所有后端接口记录 `requestId`、`userId`、`role`、`action`；关键操作写 `ops_logs`。
- **部署**：`cloud/functions/api` 使用 `npm install && npm run build`；Admin `npm run build` 部署到静态托管；小程序配置合法域名、环境 ID `zhounian-8gwpmgtkb16bba0a`。

## 5. 安全与可扩展
- 防刷：二维码签名 + 时间窗 + nonce（DB 集合 `qrcode_nonce` 记录已使用 nonce）；同日同线路写票根前先查询幂等。
- 幂等：核销使用两阶段（lock -> confirm）并在事务中完成；发券 code 唯一索引。
- 扩展：`services/api.ts` 预留 L2/L3 接口；`admin/pages/ops` 预留库存导入；后续可接入内容安全机审。

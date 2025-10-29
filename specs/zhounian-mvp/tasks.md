# 实施计划

- [ ] 1. MiniProgram 架构与配置  
  - 初始化 `miniprogram/` 目录结构、TabBar 页面与占位 UI（MP-01）。  
  - 建立 `config/index.ts`、`services/http.ts`、`services/api.ts`、`mocks/*.json`，实现 Mock/Live 开关（MP-02/03）。  
  - _需求: 1_

- [ ] 2. MiniProgram 核心功能  
  - 实现登录缓存（auth.ts）、扫码解析（qrcode.ts）、图片压缩（image.ts）、打卡提交与最近记录（MP-04~07）。  
  - 完成首页/兑换/个人中心的数据渲染、进度条和兑换记录（MP-08~09）。  
  - _需求: 1_

- [ ] 3. CloudBase 云函数基础  
  - 创建 `cloud/functions/api`，配置 TypeScript、tcb-router、中间件、日志与错误处理（BE-01~03）。  
  - 实现 `/auth/login`、`/qrcode/resolve`、`/upload/presign`、`/checkin/submit` 基础链路（BE-04~07）。  
  - _需求: 2_

- [ ] 4. CloudBase 业务逻辑  
  - 审核接口（`/audit/:id/pass|reject`）、票根写入与合成引擎（L1），含事务与互斥锁（BE-08~10）。  
  - 核销接口（`/redeem/verify|confirm`）、库存更新、日志写入（BE-11）。  
  - _需求: 2_

- [ ] 5. Admin H5  
  - 初始化 Vue3/Vite/ElementPlus，完成登录、路由守卫（AD-01）。  
  - 审核台实现列表、详情抽屉、通过/拒绝操作；核销台提供校验与确认；配置台读写基础数据（AD-02~03）。  
  - _需求: 3_

- [ ] 6. 测试与验证  
  - 编写测试文档（小程序、API、Admin、端到端），包含 Mock/Live 流程与配置要求（需求 4）。  
  - 进行 MP/BE/AD 联调，完成从扫码到核销的演练（E2E-01）。  
  - _需求: 4_

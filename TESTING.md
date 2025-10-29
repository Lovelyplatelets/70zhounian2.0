# 测试指引

本文按“环境准备 → 小程序（Mock）→ 云函数（Live）→ Admin H5 → 端到端演练 → 注意事项”的顺序提供可执行步骤。请逐一完成并纪录结果。

---

## 1. 环境准备
1. **确认 CloudBase 环境**  
   - 环境 ID：`zhounian-8gwpmgtkb16bba0a`。  
   - 在 `cloudbaserc.json` 中确认默认环境与上述 ID 一致。
2. **部署 HTTP 云函数入口**  
   - 进入 `cloud/functions/api`，执行 `npm install && npm run build`。  
   - 在 CloudBase 控制台创建云函数 `api`，上传 `dist/` 与依赖，开启 HTTP 触发器，记录访问域名，记作 `https://<domain>/api`。
   - （              部署步骤（假设你已通过浏览器登录腾讯云 CloudBase 控制台）

                   1. 进入环境与云函数列表
                       - 打开 CloudBase 控制台 (https://console.cloud.tencent.com/tcb)。
                       - 选择环境 zhounian-8gwpmgtkb16bba0a（若当前不是该环境，在页面左上角下拉切换）。
                       - 侧边栏点击 「云函数」，进入云函数列表页。
                   2. 创建名为 api 的云函数
                       - 点击页面右上角 「新建」 按钮。
                       - 在弹窗中：
                           - 函数名称填入 api。
                           - 运行环境选择与项目对应的 Node.js 版本（如 Node.js 16）。
                           - 触发方式保持默认（稍后单独开 HTTP 触发器）。
                           - 上传方式选择 「本地上传文件」。
                       - 点击「下一步」进入上传页面。
                   3. 上传代码包
                       - 在项目本地（cloud/functions/api 目录）执行：

                         npm run build
                       - 打包 dist 与生产依赖：

                         npm install --production
                         这样目录下会只保留生产依赖在 node_modules。
                       - 将 dist/、node_modules/、package.json、package-lock.json（如存在）压缩成 zip（或使用控制台的拖拽上传，多选文件
                         夹/文件）。
                       - 在控制台上传该压缩包。
                       - 入口函数保持默认 index.main（若 dist/index.js 导出的是 main，就填 main；可按实际入口确认）。
                       - 点击「完成」创建函数。
                   4. 配置环境变量
                       - 在函数详情页点击「基础配置」→「环境变量」，添加：

                         ACTIVITY_ID=ZHOUNIAN70
                         SIGN_SECRET=your-sign-secret
                         TOKEN_SECRET=your-jwt-secret
                         TOKEN_TTL=86400
                         DEV_BYPASS_LOGIN=true
                         UPLOAD_PREFIX=checkins/
                       - 根据需要再加 ADMIN_PASSWORD 等自定义变量，保存后务必「重新部署」让变量生效。
                   5. 开启 HTTP 触发器
                       - 函数详情页选择「触发管理」。
                       - 点击「创建触发器」，类型选择 「HTTP 触发器」。
                       - 触发路径可保持默认 /，安全级别可选“免鉴权”（按项目需求）。
                       - 创建完成后，列表会显示访问地址，如：

                         https://service-xxxxx-1234567890.tcloudbaseapp.com/api

                         > 注意页面展示的 URL 通常形如 https://service-xxxxx-xxxxx.tcloudbaseapp.com/api/<函数名>，若结尾带 /api/ 等路
                         > 径，需要记录实际基准路径，后续在配置中统一使用。
                   6. 验证部署
                       - 在触发器详情或函数日志页面，点击「测试」或复制 URL + /health 等接口进行 curl 测试（参考 TESTING.md 第 3 部分）。
                       - 若日志显示函数正常执行，即部署成功。

                   完成以上步骤后，就可以把该域名填回小程序和 Admin 配置（miniprogram/config/index.ts 的 apiBaseUrl、admin/.env 的
                   VITE_API_BASE），后续接口调用都会通过这个云函数入口。
                 ）
3. **配置环境变量**（控制台 > 云函数 `api` > 配置）  
   - `ACTIVITY_ID=ZHOUNIAN70`  
   - `SIGN_SECRET=<自定义扫码签名密钥>`  
   - `TOKEN_SECRET=<自定义 JWT 密钥>`  
   - `TOKEN_TTL=86400`  
   - `DEV_BYPASS_LOGIN=true`（联调阶段可打开，正式前关闭）  
   - `UPLOAD_PREFIX=checkins/`
4. **初始化数据库集合（CloudBase 文档型数据库）**  
   - 进入 CloudBase 控制台 → 选择环境 `zhounian-8gwpmgtkb16bba0a` → 左侧点击「数据库」→「集合」，使用 **文档数据库**（无需 MySQL）。  
   - 依次新建集合：`users`、`checkins`、`tickets`、`series`、`vouchers`、`rewards_inventory`、`ops_logs`。  
   - 下方提供符合导入规范的 JSON 数�?(键仅包含字母数字下划线、无空值，CloudBase 系统字段 `_id` 为唯一例外，用于固定文档 ID，请保持不变)。  
     - **users.json**（运营与测试账号，导入时确保 `_id` 与账号一致）  
       ```json
       [
         {
           "_id": "auditor001",
           "account": "auditor001",
           "nickName": "审核员张三",
           "roles": ["auditor"],
           "password": "A123456!"
         },
         {
           "_id": "redeemer001",
           "account": "redeemer001",
           "nickName": "核销员李四",
           "roles": ["redeemer"],
           "password": "R123456!"
         },
         {
           "_id": "ops001",
           "account": "ops001",
           "nickName": "运营王五",
           "roles": ["ops"],
           "password": "O123456!"
         }
       ]
       ```  
     - **checkins.json**（示例打卡记录，可按需扩展）  
       ```json
       [
         {
           "_id": "checkinMock001",
           "userId": "mock-user-001",
           "lineId": "line-nanjing-road",
           "checkpointId": "checkpoint-01",
           "mediaKey": "checkins/mock-user-001/photo-001.jpg",
           "activityId": "ZHOUNIAN70",
           "status": "submitted",
           "createdAt": 1730000000000,
           "dayKey": "2024-10-15"
         }
       ]
       ```  
     - **tickets.json**（7 张不同线路的示例票根，便于触发合成逻辑）  
       ```json
       [
         {
           "_id": "ticketMock001",
           "userId": "mock-user-001",
           "lineId": "line-nanjing-road",
           "checkpointId": "checkpoint-01",
           "lineName": "南京路纪念线",
           "color": "#2563EB",
           "status": "active",
           "issuedAt": 1730003600000,
           "createdAt": 1730003600000
         },
         {
           "_id": "ticketMock002",
           "userId": "mock-user-001",
           "lineId": "line-bund-memory",
           "checkpointId": "checkpoint-02",
           "lineName": "外滩记忆线",
           "color": "#DC2626",
           "status": "active",
           "issuedAt": 1730003605000,
           "createdAt": 1730003605000
         },
         {
           "_id": "ticketMock003",
           "userId": "mock-user-001",
           "lineId": "line-peoplesquare",
           "checkpointId": "checkpoint-03",
           "lineName": "人民广场线",
           "color": "#16A34A",
           "status": "active",
           "issuedAt": 1730003610000,
           "createdAt": 1730003610000
         },
         {
           "_id": "ticketMock004",
           "userId": "mock-user-001",
           "lineId": "line-centurypark",
           "checkpointId": "checkpoint-04",
           "lineName": "世纪公园线",
           "color": "#FACC15",
           "status": "active",
           "issuedAt": 1730003615000,
           "createdAt": 1730003615000
         },
         {
           "_id": "ticketMock005",
           "userId": "mock-user-001",
           "lineId": "line-hongqiao",
           "checkpointId": "checkpoint-05",
           "lineName": "虹桥枢纽线",
           "color": "#9333EA",
           "status": "active",
           "issuedAt": 1730003620000,
           "createdAt": 1730003620000
         },
         {
           "_id": "ticketMock006",
           "userId": "mock-user-001",
           "lineId": "line-xujiahui",
           "checkpointId": "checkpoint-06",
           "lineName": "徐家汇风情线",
           "color": "#EC4899",
           "status": "active",
           "issuedAt": 1730003625000,
           "createdAt": 1730003625000
         },
         {
           "_id": "ticketMock007",
           "userId": "mock-user-001",
           "lineId": "line-lujiazui",
           "checkpointId": "checkpoint-07",
           "lineName": "陆家嘴金融线",
           "color": "#0EA5E9",
           "status": "active",
           "issuedAt": 1730003630000,
           "createdAt": 1730003630000
         }
       ]
       ```  
     - **series.json**（示例套票记录，对应上方 7 张票根）  
       ```json
       [
         {
           "_id": "seriesMock001",
           "userId": "mock-user-001",
           "ticketIds": [
             "ticketMock001",
             "ticketMock002",
             "ticketMock003",
             "ticketMock004",
             "ticketMock005",
             "ticketMock006",
             "ticketMock007"
           ],
           "status": "sealed",
           "createdAt": 1730007200000
         }
       ]
       ```  
     - **vouchers.json**（示例券码数据，含待核销与已核销两种状态）  
       ```json
       [
         {
           "_id": "voucherMock001",
           "userId": "mock-user-001",
           "level": "L1",
           "code": "ZHNR-001-0001",
           "status": "issued",
           "issuedAt": 1730010800000,
           "reservedAt": 1730010800000
         },
         {
           "_id": "voucherMock002",
           "userId": "mock-user-001",
           "level": "L1",
           "code": "ZHNR-001-0002",
           "status": "redeemed",
           "issuedAt": 1729000000000,
           "redeemedAt": 1729086400000,
           "redeemedBy": "redeemer001"
         }
       ]
       ```  
     - **rewards_inventory.json**（礼遇库存基线，便于核销流程校验）  
       ```json
       [
         {
           "_id": "inventoryL1",
           "level": "L1",
           "stock": 500,
           "reserved": 10,
           "redeemed": 5
         },
         {
           "_id": "inventoryL2",
           "level": "L2",
           "stock": 200,
           "reserved": 0,
           "redeemed": 0
         },
         {
           "_id": "inventoryL3",
           "level": "L3",
           "stock": 50,
           "reserved": 0,
           "redeemed": 0
         }
       ]
       ```  
     - **ops_logs.json**（示例后台操作日志，可用于测试审计功能）  
       ```json
       [
         {
           "_id": "opslog001",
           "operatorId": "ops001",
           "action": "create_line",
           "detail": {
             "lineId": "line-nanjing-road",
             "name": "南京路纪念线"
           },
           "createdAt": 1730014400000
         }
       ]
       ```  
   - 可选：将每段 JSON 保存为单独文件后，通过 CloudBase 控制台「导入」或使用 `tcb database:import -e zhounian-8gwpmgtkb16bba0a -c <collection> --file <path>` 批量导入；导入完毕后，可在控制台中按需调整或继续补充数据。  
   - 索引推荐设置：  
     1. **`vouchers` 集合唯一索引**  
        - 控制台 → `vouchers` → 「索引」→「新增索引」。  
        - 在「字段配置」处新增一行，字段名填入 `code`，排序方向选择升序 `1`。  
        - 开启「唯一索引」开关后保存，索引名称可填写 `uniq_code`。  
     2. **`checkins` 集合联合索引**  
        - 控制台 → `checkins` → 「索引」→「新增索引」。  
        - 添加两行字段：第一行 `userId` 方向 `1`，第二行 `dayKey` 方向 `1`。  
        - 勾选「唯一索引」，名称可设置为 `uniq_user_day`，保存即可。  
5. **小程序配置**  
   - 修改 `miniprogram/config/index.ts`：确认 `envId` 为当前环境，`apiBaseUrl` 指向 HTTP 触发器域名。  
   - 初始测试使用 `mode: 'mock'`。
6. **Admin H5 配置**  
   1. **确认 API 域名**：在 CloudBase 控制台 → 云函数 `api` → 「触发管理」复制 HTTP 访问域名，形如 `https://zhounian-xxxx.ap-shanghai.app.tcloudbase.com/api`。  
   2. **写入环境变量**：在仓库 `admin/` 目录下创建或编辑 `.env` 文件，加入  
      ```
      VITE_API_BASE=https://<域名>/api
      ```  
      该值会被 `vite.config.ts` 注入到前端，保证所有请求走同一云函数入口。  
   3. **安装依赖并启动开发服务器**：在 `admin/` 执行  
      ```bash
      npm install
      npm run dev
      ```  
      默认打开 `http://localhost:5174`，浏览器访问即可预览 Admin 界面。  
   4. **登录验证**：使用 `users` 集合中预置账号（如 `auditor001` / `A123456!`）登录；进入审核台、核销台、配置台，确认数据均能通过新域名读取。若出现 401，检查 token 是否过期或角色/密码是否匹配。  
   5. **可选部署**：需要上线时执行 `npm run build`，将生成的 `admin/dist` 上传到 CloudBase 静态托管。  

---

## 2. 小程序（Mock 模式验证）
> 在微信开发者工具中运行，保持 `mode: 'mock'`。

1. **启动与登录缓存**  
   - 重新编译小程序，首次进入任意页面。  
   - 在“工具 > 存储”中确认出现 `ZHOUNIAN_TOKEN`，值为 `mock-token`。
2. **首页数据展示**  
   - 打开“首页”，应看到：  
     - 分类滑条包含“全部票根 + 6 条蓝色标签”；  
     - 网格出现 6 张彩色票根 + 1 张虚线占位卡；  
     - “收集统计”区域（线路数 6 / 总票根 14 / 连续 42）；  
     - 三段进度条显示 2/7、14/17、14/70。
3. **扫码解析流程**  
   - 切换到“去打卡”页，点击“扫码识别”后在调试器中输入模拟字符串：  
     `ZHOUNIAN70|L1|CP01|<当前10位时间戳>|nonce123|xxxx`。  
   - 弹窗应展示线路与打卡点；若异常，提示“二维码无效”。
4. **上传与预览**  
   - 点击“拍照/相册选择”，选择任意图片。  
   - 压缩后应展示缩略图、文件大小与“重选”按钮。
5. **提交打卡（Mock）**  
   - 在已扫码和上传后，点击“提交打卡”。  
   - toast 显示“提交成功，等待审核”，页面顶部“最近打卡”出现新记录，状态为“审核中”。
6. **兑换页与个人中心**  
   - “去兑换”应列出初级/中级/高级礼遇，L1 按钮可点击提示“已开放”，L2/L3 显示“继续收集”。  
   - “个人中心”展示昵称（默认 mock 用户）、ID、统计卡片、菜单与活动规则文字。

完成以上 6 步并截图或记录结果。

---

## 3. 云函数 API（Live 接口验证）
> 将小程序 `mode` 切换到 `live` 前，先使用 `curl` / Postman 验证接口。以下示例使用 curl，`\` 表示换行。

1. **获取用户 token（DEV_BYPASS_LOGIN=true 简化版）**
   ```bash
   BASE=https://<domain>/api
   curl -X POST "$BASE/auth/login" -H "Content-Type: application/json" -d '{"code":"test-openid"}'
   ```
   - 期望返回：`{"data":{"token":"...","user":{"id":"test-openid",...}}}`。
   - 记录 `token` 用于后续接口。
2. **二维码解析**  
   - 先根据签名算法生成 payload：
     ```bash
     TS=$(date +%s)
     RAW="ZHOUNIAN70|L1|CP01|$TS|nonce123"
     SIGN=$(python - <<'PY'
import hashlib, hmac, os
secret = os.environ.get("SIGN_SECRET", "zhounian")
raw = os.environ["RAW"]
sign = hmac.new(secret.encode(), raw.encode(), hashlib.sha256).hexdigest()
print(sign)
PY)
     ```
     > 如果本地无 Python，可临时在服务器生成，或将 SIGN_SECRET 设为固定值并手算。
   - 调用接口：
     ```bash
     curl -H "Authorization: Bearer <token>" \
          -H "Content-Type: application/json" \
          -X POST "$BASE/qrcode/resolve" \
          -d "{\"payload\":\"$RAW|$SIGN\"}"
     ```
   - 期望返回 `{activityId,lineId,checkpointId,validUntil,nonce}`。
3. **提交打卡记录**
   ```bash
   curl -H "Authorization: Bearer <token>" \
        -H "Content-Type: application/json" \
        -X POST "$BASE/checkin/submit" \
        -d '{"lineId":"L1","checkpointId":"CP01","mediaKey":"mock/cos/key.jpg"}'
   ```
   - 记录返回的 `checkinId`。
4. **审核通过（使用运营账号 token）**
   - 调用登录接口获取运营 token：`{"account":"auditor001","password":""}`（示例）。  
   ```bash
   curl -H "Authorization: Bearer <auditorToken>" \
        -X POST "$BASE/audit/<checkinId>/pass"
   ```
   - 期望返回 `{data: { ok: true }}`，并在数据库 `tickets` 中新增一条记录。
5. **查看进度与券码**
   ```bash
   curl -H "Authorization: Bearer <token>" "$BASE/progress"
   curl -H "Authorization: Bearer <token>" "$BASE/vouchers"
   ```
   - 进度中 `basic.current` 应 ≥1，`vouchers` 至少包含一张 `L1` 券。
6. **核销流程**
   - 校验券码：
     ```bash
     curl -H "Authorization: Bearer <auditorToken>" \
          -H "Content-Type: application/json" \
          -X POST "$BASE/redeem/verify" \
          -d '{"code":"<券码>"}'
     ```
   - 若返回可用券，再调用：
     ```bash
     curl -H "Authorization: Bearer <redeemerToken>" \
          -H "Content-Type: application/json" \
          -X POST "$BASE/redeem/confirm" \
          -d '{"code":"<券码>"}'
     ```
   - 期望返回 `status: redeemed`，数据库中该券状态更新。
7. **运营配置接口**
   - 查看线路：`curl -H "Authorization: Bearer <opsToken>" "$BASE/ops/lines"`。  
   - 新增线路：`curl -X POST ... -d '{"name":"70周年纪念线","checkpoints":["人民广场","江滨文化广场"]}'`。  
   - 查看库存：`curl -H "Authorization: Bearer <opsToken>" "$BASE/ops/inventory"`。

---

## 4. Admin H5 测试
1. **启动本地服务**  
   ```bash
   cd admin
  npm run dev
   ```
   - 浏览器访问 `http://localhost:5174`。
2. **登录**
   - 使用 `users` 集合中配置的账号，例如 `auditor001` / `<密码>`。  
   - 登录成功后默认跳转“审核台”。
3. **审核台**  
   - 点击“刷新”，应加载待审核列表。  
   - 点击某一行打开右侧抽屉，检查媒体信息（Mock 环境显示提示）。  
   - 点击“通过”或“拒绝”，确认弹窗提示成功，并且列表移除该条记录。
4. **核销台**  
   - 切换至“核销台”，输入券码（来自前一章节的 Live 接口）。  
   - 点击“校验”应显示券详情。  
   - 若券状态为 `issued`，点击“确认核销”，成功后状态更新为“redeemed”。
5. **配置台**  
   - 新建线路：在右侧表单输入线路名称和打卡点（用中文逗号或英文逗号分隔），点击“保存”，左侧表格应出现新记录。  
   - 查看库存：下方表格显示 `rewards_inventory` 中的等级、库存和已核销数量。

---

## 5. 端到端联调（Live 模式）
按照以下顺序模拟真实业务闭环。建议使用真机或开发者工具（需将 `miniprogram/config/index.ts` 的 `mode` 改为 `live`，并在小程序后台配置合法域名）。

1. **乘客端操作**  
   1. 打开小程序 → 去打卡 → 扫描真实/测试二维码（需合法签名）→ 上传现场照片 → 点击“提交打卡”。  
   2. 在小程序“最近打卡”看到状态为“审核中”。
2. **审核员操作**  
   1. 登录 Admin → 审核台，刷新列表找到刚提交的记录。  
   2. 查看详情后点击“通过”。  
   3. 确认右侧提示成功并返回列表。
3. **乘客端查看礼遇**  
   - 回到小程序“去兑换”页，确认出现新的 `L1` 礼遇券，点击查看券码。
4. **核销员操作**  
   1. Admin → 核销台，输入乘客展示的券码并“校验”。  
   2. 点击“确认核销”，提示成功后券状态变为“已核销”。  
   3. 小程序“兑换记录”同步呈现已核销状态。
5. **数据核对**  
   - 在数据库中检查：  
     - `tickets` 对应记录 `status=consumed`；  
     - `vouchers` 对应记录 `status=redeemed` 且 `redeemedBy` 为核销员账号；  
     - `rewards_inventory` 中对应等级的 `redeemed` 计数加 1；  
     - `ops_logs`（如开启）写入相关操作。

---

## 6. 注意事项
- Mock 模式仅用于前端自测，切换到 Live 时务必关闭 `DEV_BYPASS_LOGIN` 并使用真实微信登录换取 openId。  
- 所有写接口需携带 `Authorization` 头；若返回 401，请检查 token 是否过期或角色是否匹配。  
- 二维码签名使用 `HMAC-SHA256`，签名字符串格式：`ACTIVITY_ID|lineId|checkpointId|timestamp|nonce`。  
- 如需扩展 L2/L3 礼遇，请在 `synthesizeL1Vouchers` 基础上补充贪心算法并调整库存逻辑。  
- 部署到正式环境前，请禁用 mock 数据、确认 COS 上传与内容安全策略符合活动规范。

---

完成以上步骤后，即可对 MiniProgram、云函数和 Admin H5 的 MVP 功能进行全面验证。如在某一步失败，可根据接口返回或日志进行排查，再重复该步骤直至通过。

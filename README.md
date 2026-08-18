# Authentication System — 安全導向會員認證系統

一套以安全性為核心設計的 Node.js 會員認證系統，提供帳號註冊、密碼登入、JWT Session 管理、Refresh Token Rotation、Token Reuse Detection 以及 TOTP 多因素認證（MFA）。

本專案採用 **Defense in Depth（縱深防禦）** 設計原則，針對 OWASP Top 10 所涵蓋的常見 Web 安全風險，並參考 NIST SP 800-63-4 與 OWASP ASVS 5.0 的安全設計原則，建立認證與 Session 防護機制。

---

## Security Scope 安全範圍說明

本專案為安全導向的 Authentication Reference Implementation，實作多項生產級安全控制，但目前仍使用**記憶體資料儲存**（非持久化資料庫），部分分散式部署所需的 Atomic Transaction、Distributed Lock、集中式 Rate Limit 與完整 Security Audit Logging 尚未實作。

因此，本專案**不宣稱**已通過 OWASP ASVS 5.0 驗證、NIST SP 800-63-4 合規認證或任何正式安全認證。正式部署前應完成：

- 第三方滲透測試（Penetration Test）
- 依實際部署環境進行 Threat Modeling
- 逐項驗證適用的 ASVS requirements
- 替換記憶體儲存為正式資料庫（PostgreSQL / MongoDB / Redis）

---

## 功能列表

| 功能 | 說明 |
|------|------|
| 使用者註冊 | 支援帳號註冊，可指定初始職責（預設為一般員工），內建密碼強度檢查與常見弱密碼黑名單（Top 200+） |
| 使用者登入 | 支援帳號密碼登入，整合 MFA 驗證流程，具備漸進式延遲與全域風險分數防護 |
| Access Token | 短期 JWT（15 分鐘），儲存於前端記憶體 |
| Refresh Token | 長期 Token（7 天），儲存於 HttpOnly Cookie，並以 SHA-256 雜湊儲存 |
| Refresh Token 輪換 | 每次刷新自動輪換，舊 Token 立即撤銷，並記錄取代關係 |
| Refresh Token 重放檢測 | 偵測到舊 Token 重複使用，自動撤銷整個 Token Family，強制重新登入 |
| MFA 多因素認證 | TOTP（RFC 6238），支援 Google Authenticator、Authy 等應用程式 |
| MFA 設定流程 | 產生 QR Code 與 Secret，驗證後啟用，Secret 以 AES-256-GCM 加密儲存 |
| 職責導向權限管理（RBAC） | 基於職責（Responsibility）的權限控制，支援繼承、層級管理與資源所有權檢查 |
| 登出功能 | 撤銷 Refresh Token，清除 Cookie |
| 使用者資訊查詢 | 取得當前登入使用者基本資料與職責資訊 |

---

## 專案結構 Project Structure

```
project-root/
├── .env                          # 環境變數設定
├── package.json                  # 相依套件
├── server.js                     # 應用程式進入點
├── config/
│   └── index.js                  # 集中式設定管理
├── models/
│   ├── user.model.js             # 使用者資料模型（含權限輔助方法）
│   ├── role.model.js             # 職責與權限定義
│   ├── refreshToken.model.js     # Refresh Token 資料模型（含軟刪除）
│   └── loginAttempt.model.js     # 登入嘗試紀錄（漸進延遲）
├── services/
│   ├── password.service.js       # 密碼雜湊 / 驗證（Argon2id + Pepper）
│   ├── jwt.service.js            # JWT 簽發 / 驗證邏輯
│   ├── totp.service.js           # TOTP（MFA）邏輯（含加密）
│   ├── loginDelay.service.js     # 漸進式延遲與全域風險分數
│   └── mfaLock.service.js        # MFA 鎖定機制
├── controllers/
│   ├── auth.controller.js        # 註冊 / 登入 / 登出 / 刷新
│   ├── mfa.controller.js         # MFA 設定 / 驗證
│   ├── admin.controller.js       # 管理功能（使用者列表、刪除、職責更新）
│   ├── user.controller.js        # 使用者資料操作（個人資料、部門資料）
│   ├── project.controller.js     # 專案管理（建立、列表、任務）
│   ├── finance.controller.js     # 財務資料檢視與審核
│   └── hr.controller.js          # 人事招募與職責分配
├── middleware/
│   ├── authenticate.js           # 身分驗證中介層
│   ├── authorize.js              # 權限檢查中介層（支援所有權與部門範圍）
│   ├── rateLimiters.js           # 速率限制中介層
│   └── errorHandler.js           # 統一錯誤處理
├── routes/
│   └── auth.routes.js            # 路由定義（含所有權限保護路由）
└── utils/
    ├── crypto.util.js            # 加解密輔助函式
    └── constants.js              # 常數（含 Top 200+ 弱密碼黑名單）
```

### 檔案檢查清單 Checklist

| 檔案 | 狀態 | 備註 |
|---|---|---|
| `.env` | 需依環境自行填入密鑰 |
| `package.json` |  |
| `server.js` | |
| `config/index.js` | |
| `models/user.model.js` |  |
| `models/refreshToken.model.js` |  |
| `models/loginAttempt.model.js` |  |
| `services/password.service.js` | |
| `services/jwt.service.js` | |
| `services/totp.service.js` |  |
| `services/loginDelay.service.js` |  |
| `services/mfaLock.service.js` |  |
| `controllers/auth.controller.js` |  |
| `controllers/mfa.controller.js` |  |
| `middleware/authenticate.js` |  |
| `middleware/rateLimiters.js` |  |
| `middleware/errorHandler.js` | |
| `routes/auth.routes.js` |  |
| `utils/crypto.util.js` |  |
| `utils/constants.js` | 內含 Top 200+ 弱密碼 |

> 以上為程式碼檔案的**存在性 / 完成度**檢查表，並非功能或安全性的自動化測試結果。正式合併或部署前，仍建議針對各檔案進行程式碼審查（Code Review）與單元測試。

---

## Security Control Mapping 安全控制對照表

本系統針對以下安全威脅實施了縱深防禦機制：

| 威脅 / 控制 | 防護機制 | 參考標準 |
|---|---|---|
| Credential Stuffing / Brute Force | IP + 使用者名稱漸進式延遲（1s→2s→5s→10s→20s）；全域失敗計數器（跨 IP 累計，15 分鐘 TTL）；登入端點速率限制（10 次/15 分鐘/IP） | OWASP A07:2021 |
| 分散式暴力破解（Distributed Attack） | 全域風險分數（單一帳號跨 IP 累計）；超過閾值強制增加額外延遲（最高 +30 秒）；帶 TTL 的自動衰減機制（15 分鐘） | OWASP A07:2021 |
| 帳號列舉（Account Enumeration） | 註冊：統一返回「Registration failed」；登入：統一返回「Invalid credentials」；MFA 鎖定：統一返回 401（不透露為 MFA 鎖定）；計時攻擊防護：不存在帳號執行虛擬 Argon2 驗證 | OWASP A07:2021 |
| 密碼儲存安全（Credential Storage） | Argon2id 雜湊（OWASP 首選）；Pepper（應用層級機密，不儲存於資料庫）；每個使用者唯一鹽值 | OWASP A02:2021 / A07:2021 |
| Refresh Token 保護（Token Protection） | 儲存 SHA-256 雜湊值（非明文）；HttpOnly Cookie（降低 XSS 導致 Token 竊取的風險）；資料庫洩漏時無法直接取得可用的 Refresh Token | OWASP A02:2021 / A07:2021 |
| Refresh Token 重放攻擊（Reuse Detection） | Token Family 機制（同一 Family 可追溯）；偵測到已撤銷 Token 重複使用 → 撤銷整個 Family；強制使用者重新登入 | OWASP A07:2021 |
| Refresh Token 競爭條件（Race Condition） | 單一 Node Instance：記憶體樂觀鎖保護；多節點部署：須使用 DB Transaction / Distributed Lock | OWASP A07:2021 |
| MFA 暴力破解（MFA Brute Force） | MFA 驗證失敗獨立計數（最多 3 次）；超過 3 次鎖定該使用者 15 分鐘；MFA Verify 端點專用速率限制（5 次/15 分鐘/IP）；密碼失敗與 MFA 失敗分開計數 | OWASP A07:2021 |
| MFA 設定暴力破解 | MFA 設定啟用專用速率限制（5 次/15 分鐘/IP）；MFA 驗證啟用失敗計數（最多 3 次）；Setup Session 過期機制（5 分鐘） | OWASP A07:2021 |
| MFA Secret 保護 | TOTP Secret 加密儲存（AES-256-GCM）；Setup Session 僅回傳 Secret 一次；金鑰來自環境變數，不寫入程式碼；生產環境強制啟用加密 | OWASP A02:2021 / A07:2021 |
| 跨站腳本（XSS） | HttpOnly Cookie（降低 XSS 導致 Token 竊取的風險）；Access Token 儲存於記憶體（非 localStorage）；Helmet 安全標頭（包含 CSP） | OWASP A03:2021 |
| 跨站請求偽造（CSRF） | SameSite Cookie（Strict / Lax）；Refresh Token 僅用於 POST 請求 | OWASP A01:2021 |
| JWT 演算法混淆（Algorithm Confusion） | 簽章驗證強制指定 `algorithms: ['HS256']`；驗證時檢查 `iss`、`aud`、`exp` | OWASP A02:2021 |
| 資訊洩露（Information Disclosure） | 所有錯誤訊息通用化（不區分帳號存在與否）；不記錄密碼、Token 等敏感資訊於日誌 | OWASP A01:2021 / A07:2021 |
| 註冊服務 DoS（Argon2 濫用） | 註冊端點速率限制（5 次/15 分鐘/IP）；請求體大小限制（10KB）；密碼長度上限（128 字元） | OWASP A04:2021 |
| 帳號鎖定 DoS（Lockout DoS） | 不使用帳號級永久鎖定；改採漸進式延遲 + 全域風險分數；降低攻擊者利用錯誤認證嘗試造成帳號鎖定 DoS 的風險 | OWASP A04:2021 |
| 弱密碼（Weak Password） | 密碼長度限制（12~128 字元）；內建 Top 200+ 常見弱密碼黑名單；不強制複雜度（鼓勵密碼管理員） | OWASP A07:2021 |
| 計時攻擊（Timing Attack） | 註冊：先執行 Argon2 hash 再檢查使用者是否存在；登入：不存在帳號執行虛擬 Argon2 驗證（dummyVerify）；虛擬雜湊於啟動時預先產生 | OWASP A07:2021 |
| Secure Configuration | 啟動時強制檢查密鑰長度與強度；缺失或弱密鑰 → Fail-Fast（拒絕啟動）；生產環境強制 TOTP 加密 | OWASP A05:2021 |

---

##  Security Verification Coverage

本專案目前針對以下 OWASP ASVS 5.0 領域實作相關安全控制，並持續進行驗證：

| ASVS 5.0 | 領域 | 本專案涵蓋內容 |
|---|---|---|
| V1 | Architecture, Design and Threat Modeling | Defense in Depth 設計、Fail-Fast 安全配置 |
| V2 | Authentication | Argon2id、密碼政策（12~128 字元、黑名單）、MFA（TOTP）、Brute-force Protection（延遲 + 速率限制） |
| V3 | Session Management | JWT Access Token（15m）、Refresh Token（7d）、Rotation、Reuse Detection、Cookie 安全設定 |
| V4 | Access Control | 已驗證資源的使用者權限檢查 |
| V5 | Validation, Sanitization and Encoding | Request Size 限制（10KB）、密碼長度限制、Input Validation |
| V6 | Stored Cryptography | Argon2id（Password）、AES-256-GCM（TOTP Secret）、Secret Management（環境變數） |
| V7 | Error Handling and Logging | 通用認證錯誤訊息、敏感資料不記錄於日誌 |
| V8 | Data Protection | Token / Credential 保護（SHA-256 Hash、HttpOnly Cookie） |
| V9 | Communication | Cookie Secure Flag、HSTS（透過 Helmet） |
| V11 | Business Logic | Refresh Token Rotation、Reuse Detection（Token Family）、MFA Setup / Verification 流程 |
| V13 | API and Web Service | API Authentication、Rate Limiting（Login / Register / MFA） |
| V14 | Configuration | 生產環境強制安全配置（TOTP 加密、密鑰長度檢查） |

> 重要說明：本表為 **implementation coverage mapping**（實作範圍對應），並非 ASVS 5.0 certification 或第三方 verification 結果。正式部署前應逐項驗證適用的 ASVS requirements。

---

##  職責權限矩陣

系統預設職責與權限對應如下（✅ 表示擁有該權限）：

| 權限 / 職責 | 實習生 | 一般員工 | 專業人員 | 部門主管 | C-Level | 超級管理員 |
|-------------|--------|----------|----------|----------|---------|------------|
| 檢視自己資料 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 修改自己資料 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 檢視部門資料 | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| 管理部門預算 | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| 建立專案 | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| 管理專案任務 | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| 檢視財務資料 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 財務審核 | ❌ | ❌ | ❌ | ❌ | ✅(CFO) | ✅ |
| 人資招募 | ❌ | ❌ | ✅(HR) | ✅(HR) | ✅ | ✅ |
| 分配職責權限 | ❌ | ❌ | ❌ | ✅(HR) | ✅ | ✅ |
| 系統維護 | ❌ | ❌ | ❌ | ✅(技術) | ✅ | ✅ |
| 檢視稽核日誌 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| 系統備份還原 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

>  **職責繼承關係**：超級管理員 > C-Level > 部門主管 > 專業人員 > 一般員工 > 實習生，高階職責自動繼承低階職責的所有權限。

---

## 系統架構設計原則

| 原則 | 實作方式 |
|---|---|
| 縱深防禦（Defense in Depth） | 多層安全機制疊加，單一層失效仍有其他防護 |
| 最小權限（Least Privilege） | 每個功能只授予必要的權限 |
| 預設拒絕（Deny by Default） | 所有未明確允許的操作皆被拒絕 |
| 安全預設（Secure by Default） | 嚴格的安全設定為預設值 |
| 失敗安全（Fail Secure / Fail-Fast） | 環境變數缺失或錯誤時拒絕啟動 |

---

## 快速開始

### 環境需求
- Node.js v18+
- npm / yarn

### 安裝依賴
```bash
npm install
```

### 設定環境變數

複製 `.env` 範例並填入正確的密鑰：

```env
PORT=3000
NODE_ENV=development

# JWT 密鑰（至少 32 字元，建議 64 字元）
JWT_ACCESS_SECRET=<64字元隨機字串>
JWT_REFRESH_SECRET=<64字元隨機字串>

# Pepper（至少 32 字元，與 JWT 密鑰不同）
PEPPER=<32字元隨機字串>

# Cookie 設定（開發環境可設為 false）
COOKIE_SECURE=false
COOKIE_SAMESITE=Lax    # 開發 Lax / 生產 Strict

TRUST_PROXY_COUNT=0    # 依部署架構調整（Cloudflare+Nginx=2）

# TOTP 加密（生產環境強制啟用）
ENCRYPT_TOTP_SECRET=true
TOTP_ENCRYPTION_KEY=<Base64編碼的32位元組金鑰>
```

### 產生安全金鑰
```bash
# JWT / Pepper（64 字元）
openssl rand -base64 48

# TOTP 加密金鑰（32 位元組，Base64 編碼）
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 啟動伺服器
```bash
npm start
```

瀏覽器開啟 `http://localhost:3000` 即可透過測試頁面進行功能驗證。

---

## API 端點一覽

### 公開路由（無需認證）

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/register` | 註冊新帳號（可指定職責） |
| POST | `/api/auth/login` | 登入（含 MFA） |
| POST | `/api/auth/refresh` | 刷新 Access Token |

### 一般使用者路由（需認證）

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/logout` | 登出 |
| GET | `/api/auth/me` | 取得自己的個人資料 |
| PUT | `/api/auth/users/me` | 修改自己的資料 |
| GET | `/api/auth/users/department` | 檢視部門使用者（需 USER_READ_DEPT） |
| GET | `/api/auth/admin/users` | 檢視所有使用者（需 USER_READ_ALL） |

### 專案管理

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/projects` | 建立專案（需 PROJECT_CREATE） |
| GET | `/api/auth/projects` | 列出專案（需 PROJECT_LIST） |
| PUT | `/api/auth/projects/:projectId/tasks` | 管理任務（需 PROJECT_TASK） |

### 財務管理

| 方法 | 路徑 | 說明 |
|------|------|------|
| GET | `/api/auth/finance` | 檢視財務資料（需 FINANCE_READ） |
| POST | `/api/auth/finance/approve` | 財務審核（需 FINANCE_APPROVE） |

### 人事管理

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/hr/recruit` | 人資招募（需 HR_RECRUIT） |
| PUT | `/api/auth/admin/users/:userId/role` | 分配職責（需 ROLE_ASSIGN） |

### 系統管理

| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/system/maintenance` | 系統維護（需 SYSTEM_MAINTENANCE） |
| GET | `/api/auth/system/logs` | 檢視稽核日誌（需 SYSTEM_LOGS） |
| POST | `/api/auth/system/backup` | 系統備份還原（需 SYSTEM_BACKUP） |

---

## 技術棧

| 層級 | 技術 |
|------|------|
| 執行環境 | Node.js v18+ |
| 框架 | Express 4.19.2 |
| 密碼雜湊 | Argon2id（argon2 套件） |
| JWT | jsonwebtoken 9.0.3 |
| MFA (TOTP) | speakeasy 2.0.0 + qrcode 1.5.3 |
| 速率限制 | express-rate-limit 8.3.0 |
| 安全標頭 | helmet 7.1.0 |
| 加密 | Node.js Crypto (AES-256-GCM) |

---

## 安全注意事項（Deployment Checklist）

正式部署前請務必確認：

- [  ] 替換記憶體儲存為正式資料庫（PostgreSQL / MongoDB），並啟用連線加密（TLS）
- [  ] 啟用 HTTPS（TLS 1.2+），設定 HSTS
- [  ] 設定 `COOKIE_SECURE=true`
- [  ] 生產環境設定 `COOKIE_SAMESITE=Strict`
- [  ] 生產環境強制 `ENCRYPT_TOTP_SECRET=true`（已內建 Fail-Fast）
- [  ] 所有 JWT Secret、Pepper、TOTP 加密金鑰使用密碼學安全隨機字串（≥ 32 bytes）
- [  ] 完成第三方滲透測試
- [  ] 建立 Incident Response Plan（資安事件應變計畫）
- [  ] 設定結構化日誌（Winston / Pino）與監控告警
- [  ] 實作完整的密碼重設流程（Forgot Password）
- [  ] 確認權限矩陣符合組織職責劃分

---

## 授權

本專案採用雙重授權模式：

- **非商業用途**：僅供學習、研究與內部測試使用
- **商業用途**：請聯繫作者取得商業授權

詳細授權條款請參閱 `LICENSE` 檔案。

---

## 貢獻與回饋

歡迎提出 Issue 或 Pull Request。若發現安全漏洞，請透過私有管道聯繫維護團隊，請勿公開揭露，以保護所有使用者。

---

最後更新：2026 年 8 月

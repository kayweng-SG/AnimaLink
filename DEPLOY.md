# AnimaLink 免費安全部署指南

目標：把 App 部署到公開 HTTPS 網址，供測試者註冊使用。  
架構：**Vercel（前端，免費）** + **Supabase（後端，免費）**。

> 預估時間：首次約 30–60 分鐘。  
> 月費：$0（免費額度內）。AI 諮詢若啟用 OpenAI 會另計 API 費用；未設定時自動降級本地規則引擎，仍可測試。

---

## 架構與安全邊界

```
測試者瀏覽器
    ↓ HTTPS
Vercel（靜態 SPA，僅含 VITE_* 公開變數）
    ↓ Supabase Auth + RLS
Supabase PostgreSQL / Storage / Realtime
    ↓（選填，金鑰僅存 Edge Secrets）
Edge Functions：rag-stream、share-snapshot
```

| 項目 | 做法 |
|------|------|
| 資料隔離 | Supabase RLS，飼主 A 無法讀取飼主 B 資料 |
| 前端金鑰 | 僅 `anon key`（設計上可公開，權限由 RLS 限制） |
| 特權金鑰 | `service_role`、`OPENAI_API_KEY` **僅** Edge Secrets，禁止寫入前端 |
| 登入 | Email 驗證 +（建議）Cloudflare Turnstile |
| 分享連結 | 48h 過期 token，不含 user_id |

---

## 第一步：Supabase 專案

1. 前往 [supabase.com](https://supabase.com) 註冊，**New project**（選離測試者近的區域，如 Singapore）。
2. 記下 **Project URL** 與 **anon public key**：  
   Dashboard → **Project Settings** → **API**。
3. **不要**把 `service_role` key 放進前端或 Git。

### 套用資料庫 Migration

**方式 A — Supabase CLI（建議，可重複執行）**

```bash
# 安裝 CLI：https://supabase.com/docs/guides/cli
brew install supabase/tap/supabase   # macOS

cd /path/to/AnimaLink
supabase login
supabase link --project-ref <你的-project-ref>   # ref 在 Dashboard URL 裡
supabase db push
```

**方式 B — SQL Editor 手動**

Dashboard → **SQL Editor**，依檔名時間序執行 `supabase/migrations/` 內所有 `.sql`。  
若已部分執行過，只跑尚未套用的檔案即可。

套用後在 SQL Editor 執行：

```sql
NOTIFY pgrst, 'reload schema';
```

### Auth 設定

Dashboard → **Authentication** → **Providers** → **Email**：保持啟用。

**URL Configuration**（部署完成後要再回來改一次）：

| 欄位 | 值 |
|------|-----|
| Site URL | `https://你的-app.vercel.app` |
| Redirect URLs | `https://你的-app.vercel.app/login` |
| | `http://localhost:5173/login` |

**Email Templates**：可維持預設；測試階段可在 **Users** 手動 Confirm email。

### Storage（寵物頭像）

執行 `20260713100000_pet_avatar.sql` 後應已有 `pet-avatars` bucket。  
若異常，可再跑 `supabase/repair_pet_avatar.sql`。

---

## 第二步：Edge Functions（選填但建議）

僅 **伺服器端** 設定 secrets，勿提交 Git。

```bash
cd /path/to/AnimaLink
supabase functions deploy rag-stream
supabase functions deploy share-snapshot

# 必填（分享限流雜湊）
supabase secrets set ACCESSOR_HASH_SALT=$(openssl rand -hex 32)

# 選填：啟用真實 AI 串流（會產生 OpenAI 費用）
supabase secrets set OPENAI_API_KEY=sk-...
supabase secrets set OPENAI_MODEL=gpt-4o-mini
supabase secrets set RAG_HOURLY_REQUEST_LIMIT=30
```

未設定 `OPENAI_API_KEY` 時，`/chat` 仍可用本地規則引擎回覆。

---

## 第三步：部署前端到 Vercel

### 3.1 推送程式碼到 GitHub

專案已有 remote：`https://github.com/kayweng-SG/AnimaLink.git`

```bash
git add .
git commit -m "chore: add Vercel deploy config"
git push origin main   # 或你的預設分支
```

確認 **`.env` 沒有被 commit**（已在 `.gitignore`）。

### 3.2 連接 Vercel

1. [vercel.com](https://vercel.com) 用 GitHub 登入。
2. **Add New Project** → 選 `AnimaLink` repo。
3. Framework Preset：**Vite**（通常自動偵測）。
4. Build Command：`npm run build`
5. Output Directory：`dist`
6. **Environment Variables**（Production + Preview 都加）：

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...`（anon key） |
| `VITE_RAG_SSE_URL` | `https://xxxx.supabase.co/functions/v1/rag-stream` |
| `VITE_SHARE_SNAPSHOT_URL` | `https://xxxx.supabase.co/functions/v1/share-snapshot` |

7. **Deploy**。

根目錄 `vercel.json` 已設定 SPA 路由，深層連結（如 `/chat`、`/benchmark`）不會 404。

### 3.3 部署後回 Supabase 改 Auth URL

把 Vercel 給的網址（例如 `https://animalink.vercel.app`）填入 **Site URL** 與 **Redirect URLs**（見第一步）。

---

## 第四步：（建議）Turnstile 防機器人註冊

1. [Cloudflare Dashboard](https://dash.cloudflare.com) → Turnstile → 建立站點（免費）。
2. 取得 **Site Key** → 填入 Vercel 環境變數 `VITE_TURNSTILE_SITE_KEY`。
3. **Secret Key** → Supabase Dashboard → Auth → Bot and Abuse Protection → 啟用 CAPTCHA provider **Turnstile**。
4. 重新 Deploy 前端。

---

## 第五步：給測試者

傳送：

```
https://你的-app.vercel.app
```

測試流程：

1. 開啟連結 → 註冊 Email / 密碼  
2. 到信箱點驗證連結（或請你在 Supabase Users 手動確認）  
3. 登入 → 建立寵物 → 打卡 / 測驗 / 諮詢  

### 只分享報告（免註冊）

在 SQL Editor 執行 `supabase/seed_test_share_link.sql`，複製輸出的 `/share/...` 連結（48 小時有效）。

---

## 本機開發對照

```bash
cp .env.example .env
# 編輯 .env 填入 VITE_SUPABASE_URL、VITE_SUPABASE_ANON_KEY

npm install
npm run dev        # http://localhost:5173
npm run build      # 部署前確認無錯
npm run preview    # 本機預覽 dist
```

---

## 上線前檢查清單

- [ ] 所有 migration 已 `db push` 或 SQL 執行完畢
- [ ] Vercel 環境變數已設定，且 **沒有** service_role / OpenAI key
- [ ] Supabase Site URL / Redirect URLs 含正式網域
- [ ] `.env` 未進 Git
- [ ] 用無痕視窗註冊一個新帳號走完流程
- [ ] （選填）Turnstile 已啟用
- [ ] （選填）`rag-stream` 已 deploy

---

## 免費額度參考（2026 常見方案）

| 服務 | 免費額度 | 超出後 |
|------|----------|--------|
| Vercel Hobby | 靜態託管、HTTPS、預覽部署 | 個人專案通常足夠 |
| Supabase Free | 500MB DB、1GB 檔案、50k MAU | 需升級 Pro |
| Cloudflare Turnstile | 免費 | — |
| OpenAI API | 無永久免費 | 按 token 計費；可不啟用 |

---

## 常見問題

**Build 失敗**  
本機跑 `npm run build` 看錯誤；多半是 TypeScript 或缺少環境變數。

**登入後跳轉失敗**  
Redirect URL 未加入 Supabase 白名單。

**Could not find column / schema cache**  
Migration 未跑完；執行 `NOTIFY pgrst, 'reload schema';` 或對應 `repair_*.sql`。

**AI 諮詢沒有串流**  
檢查 `VITE_RAG_SSE_URL` 與 `rag-stream` 是否 deploy；失敗時會降級本地回覆。

**想換網域**  
Vercel → Settings → Domains；並更新 Supabase Redirect URLs。

---

## 快速指令總覽

```bash
# 後端
supabase login
supabase link --project-ref <ref>
supabase db push
supabase functions deploy rag-stream
supabase functions deploy share-snapshot
supabase secrets set ACCESSOR_HASH_SALT=$(openssl rand -hex 32)

# 前端
npm run build
git push
# Vercel 自動 build；或：npx vercel --prod
```

完成後即可把 `https://xxx.vercel.app` 分享給測試者。

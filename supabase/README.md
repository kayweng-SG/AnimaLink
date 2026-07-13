# Supabase 資料庫

## 套用 Migration

在 [Supabase SQL Editor](https://supabase.com/dashboard) 執行：

```
supabase/migrations/20250629000000_phase1_schema_v1.sql
```

或使用 Supabase CLI：

```bash
supabase link --project-ref your-project-ref
supabase db push
```

## 種子資料（Mega 基準案例）

1. 在 Supabase Auth 建立測試帳號
2. 將 `user_profile.id` 設為與 `auth.users.id` 相同
3. 註冊流程（`AuthPanel`）會自動建立 `user_profile` + 名為 `Mega` 的 `pet_profile`

## 後續 Migration（依序執行）

```
supabase/migrations/20250629100000_pet_profile_breed.sql
supabase/migrations/20250629110000_assessment_record_align_columns.sql
supabase/migrations/20250629200000_pet_user_binding.sql
supabase/migrations/20250630100000_phase1_first_party_assessment.sql
supabase/migrations/20250630200000_phase2_override_alerts.sql
supabase/migrations/20250630300000_phase3_rag_share.sql
supabase/migrations/20260703000000_benchmark_weight_band.sql
supabase/migrations/20260703100000_pet_external_event.sql
supabase/migrations/20260703110000_coparent_invite.sql
supabase/migrations/20260703120000_caregiver_invite_link.sql
supabase/migrations/20260703130000_caregiver_invite_management.sql
```

**Phase 5（個人基準對比、每日遊戲推薦、外部事件）**：

- 首頁 `VitalityScoreCard`：今日活動量／情緒 vs `pet_metric_baseline` 個人基準描述
- 打卡頁 `/track`：依 PET-MBTI + 當日紀錄推薦正向遊戲（規則引擎）
- 常模卡 `BenchmarkComparisonCard`：狀態標籤（接近常模／略低於常模等）
- `/trends` 外部事件標註：執行 `20260703100000_pet_external_event.sql`

**Phase 6（RAG 串流、臨床導出、趨勢事件線）**：

- `/chat`：AI 回覆改為 SSE 式逐字串流（本地規則引擎；可選 `VITE_RAG_SSE_URL` 接 Edge Function）
- `/profile`：臨床報告 **CSV 下載** 與 **列印 PDF**（細粒度勾選，與分享快照同源）
- `/trends`：趨勢圖紫色虛線標註外部事件日期，hover 顯示事件類型

**Phase 7（週報月報、測驗續答、RAG Edge Function）**：

- `/reports`：近 7／30 天行為健康週報／月報（傳統聚合 + SSE 串流敘述）
- `/assessment`：逐題 upsert `assessment_response`，支援「繼續上次測驗」
- `supabase/functions/rag-stream`：部署後設定 `VITE_RAG_SSE_URL` 與 `OPENAI_API_KEY`

**Phase 12（外部事件刪除）**：`/trends` 外部事件列表支援軟刪除。

**Phase 13（臨床報告強化）**：導出／分享快照 v3 含每日曲線、常模對比、外部事件、完整預警指引。

**Phase 14（RAG 真實 LLM SSE）**：

- 部署 `supabase/functions/rag-stream` 並設定 `VITE_RAG_SSE_URL`
- 前端帶 Supabase Auth Token + 雙軌 citations 呼叫 Edge Function
- OpenAI `stream: true` 轉發 SSE；401／上游失敗時自動降級本地規則引擎
- `/chat` 顯示「AI 增強模式」狀態與本則回覆來源

```bash
supabase functions deploy rag-stream
supabase secrets set OPENAI_API_KEY=sk-...
# 選填：supabase secrets set OPENAI_MODEL=gpt-4o-mini
```

`.env` 範例：

```
VITE_RAG_SSE_URL=https://your-project.supabase.co/functions/v1/rag-stream
```

**Phase 15（Prompt Caching 降本）**：

- 新增 `shared/ragPromptCache.ts`：C-BARQ／PET-MBTI／就醫指引等 **靜態前綴**（≥1024 tokens）
- OpenAI 請求拆分為：`static system` → `dynamic system` → `user`（最大化前綴快取命中）
- `prompt_cache_key` 依 `petId + userId` 穩定路由（同寵物多輪對話省 input token）
- `stream_options.include_usage` 回傳 `cached_tokens` 至 `rag_stream_completed` 埋點

重新部署 Edge Function 後生效：

```bash
supabase functions deploy rag-stream
```

**Phase 4 行為趨勢（前端）**：無需新 migration，使用既有 `behavior_observation` 資料：

- `/trends` — 近 7／14 天活動量／情緒曲線與打卡熱力圖
- `/guide` — 連續打卡 7 天解鎖的限時進階行為解讀（72h）

**Phase 3 雙軌 RAG 與限時分享**：執行 `20250630300000_phase3_rag_share.sql` 後將新增：

- `share_link` / `share_snapshot`（48h JSON 快照分享）
- `rag_conversation` / `rag_message` / `rag_feedback`（AI 諮詢與回饋）
- `get_share_snapshot(token)` RPC（公開讀取，無需登入）

**Phase 2 動態預警與覆寫**：執行 `20250630200000_phase2_override_alerts.sql` 後將新增：

- `behavior_override` / `behavior_effective_hourly` / `pet_metric_baseline`
- `alert_threshold_config` / `alert_event` / `knowledge_document`
- `benchmark_external`（常模種子資料）

若開始測驗時出現 `Could not find the 'framework' column of 'assessment_record'`，代表資料表是舊版結構，請執行 `20250629110000_assessment_record_align_columns.sql`。

**多對多綁定**：執行 `20250629200000_pet_user_binding.sql` 後，一個帳號可綁定多隻寵物、一隻寵物也可綁定多個帳號（透過 `pet_user_binding` 表）。

**寵物管理（多寵物新增／切換／移除）**：執行 `20260708140000_pet_binding_self_update.sql` 後：

- `/pets`：列出帳號下所有寵物、切換使用中、新增、從帳號移除
- 首頁／個人檔案：無寵物時引導建立第一隻；有寵物時可快速切換
- 協同照顧者（MEMBER）可自行離開；主要飼主若有其他照顧者須先處理協同關係

**寵物管理補強（PRIMARY 轉移／歸檔）**：執行 `20260708150000_pet_primary_transfer_archive.sql` 後：

- `/profile` 協同照顧卡：主要飼主可將 MEMBER「設為主要」
- `/pets`：MEMBER 顯示「離開協同照顧」；PRIMARY 且無其他照顧者可「歸檔寵物」
- 歸檔會軟刪 `pet_profile` 與綁定，歷史紀錄仍保留

**飼主個人檔案**：執行 `20260709100000_user_profile_personal_fields.sql` 與 `20260709110000_user_profile_address_global.sql` 後：

- `user_profile` 新增 `nickname`、`address_city`（國家 ISO 代碼）、`address_district`（地域文字）
- 「我的」頁面可編輯暱稱與**國家／地域**（不需填寫詳細地址）
- 註冊需完成 Supabase Email 驗證後方可進入應用（請在 Supabase Auth 設定中啟用 **Confirm email**）

**Phase 8（協同照顧、打卡時間軸）**：執行 `20260703110000_coparent_invite.sql` 後：

- `/profile`：主要飼主可邀請／移除協同照顧者（email 邀請 RPC）
- `/track`：今日紀錄時間軸（依 `record_time` 排序，支援多次打卡）

**Phase 8b（邀請連結）**：執行 `20260703120000_caregiver_invite_link.sql` 後：

- `/profile` →「產生邀請連結並複製文案」：含 7 天有效連結與步驟說明
- `/invite/:token`：朋友點擊 → 步驟 1 註冊 → 步驟 2 驗證信箱 → 步驟 3 自動加入照顧

**Phase 8c（邀請管理）**：執行 `20260703130000_caregiver_invite_management.sql` 後：

- `/profile` 協同照顧卡：列出待接受邀請連結，可一鍵撤銷

**Phase 9（連續打卡、趨勢洞察）**（前端為主，無新 migration）：

- 首頁 `StreakBadge`：依 72h 有效期顯示解鎖／到期狀態
- `/track`：連續打卡進度條 + 遊戲推薦「前往打卡」按鈕
- `/trends`：外部事件與低分日交叉比對敘述

**Phase 10（動態預警中心）**（前端為主，使用既有 `alert_event`）：

- `/alerts`：列出全部未讀預警、就醫指引全文、批次已讀
- 首頁 `AlertShortcutCard`：精簡預覽 +「查看全部」
- `/chat?alertId=…`：自動預填與該預警相關的諮詢問題

**Phase 11（RAG 回饋閉環 + 熱力圖事件）**（前端為主）：

- `/chat`：恢復近 7 日對話、「新對話」、👎 修正備註彈窗
- `/trends` 熱力圖：外部事件日期紫色標記與專列交叉比對

**Phase 16（安全加固 P0–P3）**：依序執行：

```
supabase/migrations/20260710100000_pet_binding_insert_hardening.sql
supabase/migrations/20260710110000_security_p1_hardening.sql
supabase/migrations/20260710120000_security_p2_hardening.sql
supabase/migrations/20260710130000_security_p3_hardening.sql
```

- **P0**：`pet_user_binding` 禁止任意綁定他人寵物；`rag-stream` 伺服器端 context + token 上限
- **P1**：邀請預覽遮罩 email、分享/預警 RPC 驗證、信箱驗證閘門、Auth 客戶端限流
- **P2**：分享 IP 限流（`share-snapshot` Edge）、Turnstile CAPTCHA、邀請預覽防爆破
- **P3**：接受/發送協同照顧邀請須完成信箱驗證；限流日誌定期清理（`purge_old_rate_limit_logs`）

```bash
supabase functions deploy rag-stream
supabase functions deploy share-snapshot
supabase secrets set ACCESSOR_HASH_SALT=$(openssl rand -hex 32)
```

`.env` 建議：

```
VITE_SHARE_SNAPSHOT_URL=https://your-project.supabase.co/functions/v1/share-snapshot
VITE_TURNSTILE_SITE_KEY=your-turnstile-site-key
```

Supabase Dashboard → Auth → Bot and Abuse Protection：啟用 Turnstile 並填入 Secret Key。

**pg_cron（選填）**：每日清理 7 天前的限流日誌：

```sql
SELECT cron.schedule(
  'purge-rate-limit-logs',
  '0 3 * * *',
  $$SELECT purge_old_rate_limit_logs();$$
);
```

## 舊表遷移說明

若專案曾使用 `pets` / `owners` / `pet_mbti_assessments`，請在套用 v1 migration 後，手動將資料遷移至 `pet_profile` / `assessment_record`，再停用舊表。

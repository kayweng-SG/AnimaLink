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

## Sprint 4 額外 Migration

```
supabase/migrations/20250629100000_pet_profile_breed.sql
```

## 舊表遷移說明

若專案曾使用 `pets` / `owners` / `pet_mbti_assessments`，請在套用 v1 migration 後，手動將資料遷移至 `pet_profile` / `assessment_record`，再停用舊表。

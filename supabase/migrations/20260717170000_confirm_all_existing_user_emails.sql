-- 測試階段：將既有未驗證帳號標記為已驗證信箱
-- 僅更新 email_confirmed_at 為 NULL 的列，不影響已驗證帳號

UPDATE auth.users
SET
    email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
    updated_at = NOW()
WHERE email_confirmed_at IS NULL;

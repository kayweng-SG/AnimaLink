-- 修復：將所有尚未驗證的帳號標記為已驗證信箱
-- 用途：測試階段略過 Email 驗證閘門，讓既有帳號可直接登入
-- 在 Supabase Dashboard → SQL Editor 整段執行一次即可。

UPDATE auth.users
SET
    email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
    updated_at = NOW()
WHERE email_confirmed_at IS NULL;

-- 確認結果（應全部為 true）
SELECT
    id,
    email,
    email_confirmed_at IS NOT NULL AS email_verified,
    created_at
FROM auth.users
ORDER BY created_at;

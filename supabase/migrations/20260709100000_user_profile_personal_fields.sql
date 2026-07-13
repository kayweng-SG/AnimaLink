-- 飼主個人檔案：暱稱與居住縣市／鄉鎮（不含詳細地址）
BEGIN;

ALTER TABLE user_profile
    ADD COLUMN IF NOT EXISTS nickname VARCHAR(50),
    ADD COLUMN IF NOT EXISTS address_city VARCHAR(30),
    ADD COLUMN IF NOT EXISTS address_district VARCHAR(30);

COMMENT ON COLUMN user_profile.nickname IS '飼主暱稱（顯示用，非登入帳號）';
COMMENT ON COLUMN user_profile.address_city IS '居住縣市（台灣行政區）';
COMMENT ON COLUMN user_profile.address_district IS '居住鄉鎮市區';

COMMIT;

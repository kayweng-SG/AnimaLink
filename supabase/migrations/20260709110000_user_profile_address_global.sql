-- 將居住欄位語意改為全球通用的國家／地域
BEGIN;

ALTER TABLE user_profile
    ALTER COLUMN address_city TYPE VARCHAR(60),
    ALTER COLUMN address_district TYPE VARCHAR(60);

COMMENT ON COLUMN user_profile.address_city IS '居住國家（ISO 3166-1 alpha-2 代碼）';
COMMENT ON COLUMN user_profile.address_district IS '居住地域（州／省／城市，自由文字）';

COMMIT;

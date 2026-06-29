-- Phase 1 Sprint 4: 寵物檔案品種欄位
ALTER TABLE pet_profile
  ADD COLUMN IF NOT EXISTS breed_name_zh VARCHAR(50);

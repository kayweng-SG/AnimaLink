-- 允許使用者自行更新自己的 pet_user_binding（例如從帳號移除寵物、離開協同照顧）

BEGIN;

DO $$ BEGIN
    CREATE POLICY pet_user_binding_update_own ON pet_user_binding
        FOR UPDATE
        USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;

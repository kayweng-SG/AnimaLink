-- 修復 pet_user_binding INSERT 漏洞：禁止任意 user 自行綁定他人寵物
-- 僅允許 PRIMARY 綁定自己建立的 pet_profile；MEMBER 綁定須經 SECURITY DEFINER RPC

BEGIN;

DROP POLICY IF EXISTS pet_user_binding_insert_self ON pet_user_binding;

CREATE POLICY pet_user_binding_insert_creator_primary ON pet_user_binding
    FOR INSERT WITH CHECK (
        auth.uid() = user_id
        AND role = 'PRIMARY'
        AND EXISTS (
            SELECT 1 FROM pet_profile p
            WHERE p.id = pet_id
              AND p.user_id = auth.uid()
        )
    );

COMMIT;

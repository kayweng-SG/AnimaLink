-- 寵物頭像：pet_profile.avatar_url + Supabase Storage bucket

BEGIN;

ALTER TABLE pet_profile
    ADD COLUMN IF NOT EXISTS avatar_url TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'pet-avatars',
    'pet-avatars',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS pet_avatars_public_read ON storage.objects;
DROP POLICY IF EXISTS pet_avatars_insert_bound ON storage.objects;
DROP POLICY IF EXISTS pet_avatars_update_bound ON storage.objects;
DROP POLICY IF EXISTS pet_avatars_delete_bound ON storage.objects;

CREATE POLICY pet_avatars_public_read ON storage.objects
    FOR SELECT
    USING (bucket_id = 'pet-avatars');

CREATE POLICY pet_avatars_insert_bound ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'pet-avatars'
        AND user_has_pet_binding((split_part(name, '/', 1))::uuid)
    );

CREATE POLICY pet_avatars_update_bound ON storage.objects
    FOR UPDATE TO authenticated
    USING (
        bucket_id = 'pet-avatars'
        AND user_has_pet_binding((split_part(name, '/', 1))::uuid)
    )
    WITH CHECK (
        bucket_id = 'pet-avatars'
        AND user_has_pet_binding((split_part(name, '/', 1))::uuid)
    );

CREATE POLICY pet_avatars_delete_bound ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'pet-avatars'
        AND user_has_pet_binding((split_part(name, '/', 1))::uuid)
    );

COMMIT;

NOTIFY pgrst, 'reload schema';

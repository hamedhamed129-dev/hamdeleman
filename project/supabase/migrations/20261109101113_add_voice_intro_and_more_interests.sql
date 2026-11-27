/*
# Add voice intro and expand interest choices

1. Changes to profiles
- New optional column `voice_path`: storage path of the member's recorded voice introduction.
- Interests now allow 24 options (previously 11) and up to 8 selections per profile.
  Existing values are all still valid, so no data changes.

2. New storage bucket
- `voice-intros`: private bucket, up to 3 MB per file, audio files only (webm, mp4, ogg, mpeg).
- Each user can only write, read and delete files inside their own folder (named by their user id).

3. Security
- The app can write `voice_path` only through the column-level grant to the signed-in user.
- Row level security on profiles is unchanged.
- No data is removed.

4. Notes
- Safe to re-run: the column, bucket and policies are created only when missing, and the constraint is replaced.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS voice_path text;

GRANT INSERT (voice_path), UPDATE (voice_path) ON profiles TO authenticated;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_interests_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_interests_check CHECK (
  cardinality(interests) <= 8
  AND interests <@ ARRAY[
    'travel', 'music', 'sports', 'reading', 'cinema', 'cooking', 'photography', 'nature',
    'art', 'technology', 'gaming', 'fitness', 'yoga', 'coffee', 'pets', 'dancing',
    'painting', 'poetry', 'fashion', 'startups', 'history', 'science', 'volunteering', 'hiking'
  ]::text[]
);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'voice-intros',
  'voice-intros',
  false,
  3145728,
  ARRAY['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "voice_select_own_folder" ON storage.objects;
CREATE POLICY "voice_select_own_folder" ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'voice-intros' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "voice_insert_own_folder" ON storage.objects;
CREATE POLICY "voice_insert_own_folder" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'voice-intros' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "voice_delete_own_folder" ON storage.objects;
CREATE POLICY "voice_delete_own_folder" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'voice-intros' AND (storage.foldername(name))[1] = auth.uid()::text);

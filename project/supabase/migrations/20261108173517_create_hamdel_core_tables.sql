/*
# Create core tables for the Hamdel dating app

1. New Tables
- `profiles`: one row per signed-in user. Holds display name, gender, birth year, country, city, bio and the path of the profile photo.
- `likes`: records that one user liked another user's profile. A pair of users can only like each other once.
- `messages`: private direct messages between two users.

2. New Storage
- `avatars` private bucket for profile photos. Max 5 MB, JPEG, PNG or WEBP only.

3. Security
- Row level security enabled on every table.
- Profiles are visible to signed-in users only; each user can create and edit only their own profile.
- Likes are visible only to the two users involved; only the liker can create or remove a like.
- Messages are visible only to sender and recipient; the sender is filled from the session and cannot be forged.
- Photos can be read by signed-in users (needed to show profiles) and uploaded or replaced only inside the user's own folder.

4. Notes
- Ownership columns default to the signed-in user, so the app never sends them.
- All statements are idempotent and safe to re-run.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 40),
  gender text NOT NULL CHECK (gender IN ('male', 'female')),
  birth_year integer NOT NULL CHECK (birth_year BETWEEN 1940 AND 2012),
  country text NOT NULL,
  city text NOT NULL,
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 500),
  photo_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  to_user uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT likes_not_self CHECK (from_user <> to_user),
  CONSTRAINT likes_unique_pair UNIQUE (from_user, to_user)
);

CREATE INDEX IF NOT EXISTS likes_to_user_idx ON likes (to_user);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT messages_not_self CHECK (sender_id <> recipient_id)
);

CREATE INDEX IF NOT EXISTS messages_recipient_idx ON messages (recipient_id, created_at);
CREATE INDEX IF NOT EXISTS messages_sender_idx ON messages (sender_id, created_at);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON profiles TO authenticated;
GRANT INSERT (display_name, gender, birth_year, country, city, bio, photo_path) ON profiles TO authenticated;
GRANT UPDATE (display_name, gender, birth_year, country, city, bio, photo_path) ON profiles TO authenticated;

GRANT SELECT, INSERT, DELETE ON likes TO authenticated;
GRANT INSERT (to_user) ON likes TO authenticated;

GRANT SELECT ON messages TO authenticated;
GRANT INSERT (recipient_id, body) ON messages TO authenticated;

DROP POLICY IF EXISTS "profiles_select_members" ON profiles;
CREATE POLICY "profiles_select_members" ON profiles FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "likes_select_involved" ON likes;
CREATE POLICY "likes_select_involved" ON likes FOR SELECT
  TO authenticated USING (auth.uid() = from_user OR auth.uid() = to_user);

DROP POLICY IF EXISTS "likes_insert_own" ON likes;
CREATE POLICY "likes_insert_own" ON likes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = from_user);

DROP POLICY IF EXISTS "likes_delete_own" ON likes;
CREATE POLICY "likes_delete_own" ON likes FOR DELETE
  TO authenticated USING (auth.uid() = from_user);

DROP POLICY IF EXISTS "messages_select_involved" ON messages;
CREATE POLICY "messages_select_involved" ON messages FOR SELECT
  TO authenticated USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_own" ON messages FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = sender_id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "avatars_select_members" ON storage.objects;
CREATE POLICY "avatars_select_members" ON storage.objects FOR SELECT
  TO authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_insert_own_folder" ON storage.objects;
CREATE POLICY "avatars_insert_own_folder" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_update_own_folder" ON storage.objects;
CREATE POLICY "avatars_update_own_folder" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_delete_own_folder" ON storage.objects;
CREATE POLICY "avatars_delete_own_folder" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

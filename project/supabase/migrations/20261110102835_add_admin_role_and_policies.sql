/*
# Add site admin role with moderation access

1. New table
- `admin_users`: one row per administrator (user id only). Clients cannot read or write it.
- The administrator is hamedhamed129@gmail.com. The row is created for the existing account now,
  and a trigger adds it automatically if that email signs up later.

2. New function
- `is_admin()`: returns true when the signed-in user is listed in admin_users. Runs with
  owner rights and a fixed search path. Only signed-in users can call it.

3. Admin permissions (added on top of the existing owner-only rules)
- profiles: admins can delete any profile (also granted as a DELETE privilege for signed-in users).
- likes: admins can read all likes (for the dashboard counts).
- storage avatars and voice-intros: admins can delete any file, so photos and voice clips of removed profiles are cleaned up.
- Messages are NOT opened to admins.

4. Security
- Ordinary members still see and change only their own data. Admin rights come only from the admin_users table,
  which members cannot edit.
- Deleting a profile also deletes that person's likes and messages through the existing cascade rules.

5. Notes
- Safe to re-run: tables, functions, triggers and policies are created only when missing or replaced.
*/

CREATE TABLE IF NOT EXISTS admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON admin_users FROM anon, authenticated;

INSERT INTO admin_users (user_id)
SELECT id FROM auth.users WHERE lower(email) = 'hamedhamed129@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid());
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.grant_admin_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(NEW.email) = 'hamedhamed129@gmail.com' THEN
    INSERT INTO public.admin_users (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.grant_admin_on_signup() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS grant_admin_on_signup ON auth.users;
CREATE TRIGGER grant_admin_on_signup
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_admin_on_signup();

GRANT DELETE ON profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;
CREATE POLICY "profiles_delete_admin" ON profiles FOR DELETE
TO authenticated
USING (is_admin());

GRANT SELECT ON likes TO authenticated;

DROP POLICY IF EXISTS "likes_select_admin" ON likes;
CREATE POLICY "likes_select_admin" ON likes FOR SELECT
TO authenticated
USING (is_admin());

DROP POLICY IF EXISTS "avatars_delete_admin" ON storage.objects;
CREATE POLICY "avatars_delete_admin" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars' AND is_admin());

DROP POLICY IF EXISTS "voice_delete_admin" ON storage.objects;
CREATE POLICY "voice_delete_admin" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'voice-intros' AND is_admin());

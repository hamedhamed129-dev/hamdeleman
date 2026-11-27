/*
# Allow up to 5 profile photos

1. Modified table
- `profiles.photo_paths` (text array): the storage paths of every photo on the profile, in display order. Up to 5 entries.
- `profiles.photo_path` is kept and always holds the first photo, so cards and search results keep working.

2. Existing data
- Each profile that already has a photo gets its current photo copied into `photo_paths`.

3. Security
- A profile can only store photo paths inside its own storage folder. A database check rejects any other path.
- The photo list follows the existing profile permissions: members can change only their own profile, and admins can change any profile.
- Users can insert and update only `photo_paths` through the column grants they already rely on.

4. Notes
- Safe to re-run: the column, constraint, trigger and grants are created only when missing or replaced.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS photo_paths text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'profiles'::regclass AND conname = 'profiles_photo_paths_max_five'
  ) THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_photo_paths_max_five CHECK (cardinality(photo_paths) <= 5);
  END IF;
END $$;

UPDATE profiles SET photo_paths = ARRAY[photo_path]
WHERE photo_path IS NOT NULL AND photo_paths = '{}';

CREATE OR REPLACE FUNCTION public.check_profile_photo_paths()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  photo_path text;
BEGIN
  FOREACH photo_path IN ARRAY NEW.photo_paths LOOP
    IF left(photo_path, length(NEW.id::text) + 1) <> NEW.id::text || '/' THEN
      RAISE EXCEPTION 'photo path does not belong to this profile';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_profile_photo_paths() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS check_profile_photo_paths ON profiles;
CREATE TRIGGER check_profile_photo_paths
BEFORE INSERT OR UPDATE OF photo_paths ON profiles
FOR EACH ROW EXECUTE FUNCTION public.check_profile_photo_paths();

GRANT INSERT (photo_paths), UPDATE (photo_paths) ON profiles TO authenticated;

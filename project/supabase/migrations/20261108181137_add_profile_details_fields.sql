/*
# Add education, occupation, relationship goal and interests to profiles

1. New Columns on `profiles`
- `education`: highest education level, one of diploma, associate, bachelor, master, phd, other.
- `occupation`: short text describing the job (up to 60 characters).
- `looking_for`: what the person is looking for, one of serious, marriage, friendship, exploring.
- `interests`: a list of hobbies chosen from a fixed set (travel, music, sports, reading, cinema, cooking, photography, nature, art, technology, gaming). At most 11 items.

2. Security
- Each new column is granted to the signed-in role for insert and update only, matching the existing profile columns.
- Existing row level security policies are unchanged, so users still edit only their own profile.

3. Notes
- All new columns are optional at the database level so existing profiles keep working; the app asks for them when a profile is edited.
- Uses IF NOT EXISTS, so the migration is safe to re-run.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS education text
  CHECK (education IN ('diploma', 'associate', 'bachelor', 'master', 'phd', 'other'));

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS occupation text
  CHECK (char_length(occupation) BETWEEN 2 AND 60);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS looking_for text
  CHECK (looking_for IN ('serious', 'marriage', 'friendship', 'exploring'));

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS interests text[] NOT NULL DEFAULT '{}'
  CHECK (
    cardinality(interests) <= 11
    AND interests <@ ARRAY['travel', 'music', 'sports', 'reading', 'cinema', 'cooking', 'photography', 'nature', 'art', 'technology', 'gaming']::text[]
  );

GRANT INSERT (education, occupation, looking_for, interests) ON profiles TO authenticated;
GRANT UPDATE (education, occupation, looking_for, interests) ON profiles TO authenticated;

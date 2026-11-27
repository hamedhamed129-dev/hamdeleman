/*
# Tighten table grants for profiles, likes and messages

1. Problem
- The project grants full table privileges to the anon and authenticated roles by default.
- The column-level grants from the core tables migration sat on top of those broader grants, so every column stayed writable.
- Row level security still blocked the extra access, but the grants did not match the intended design.

2. Changes
- Revoke all table privileges on profiles, likes and messages from anon and authenticated.
- Re-grant only what the app uses:
  - profiles: read all rows; insert and update only the user-editable profile columns.
  - likes: read, create (only the target user column), and remove.
  - messages: read, and create (only recipient and body; the sender is filled from the session).
- The anon role gets no privileges on these tables.

3. Security
- Row level security policies are unchanged.
- No data is removed.

4. Notes
- Safe to re-run: REVOKE and GRANT are idempotent.
*/

REVOKE ALL ON profiles, likes, messages FROM anon, authenticated;

GRANT SELECT ON profiles TO authenticated;
GRANT INSERT (display_name, gender, birth_year, country, city, bio, photo_path) ON profiles TO authenticated;
GRANT UPDATE (display_name, gender, birth_year, country, city, bio, photo_path) ON profiles TO authenticated;

GRANT SELECT, DELETE ON likes TO authenticated;
GRANT INSERT (to_user) ON likes TO authenticated;

GRANT SELECT ON messages TO authenticated;
GRANT INSERT (recipient_id, body) ON messages TO authenticated;

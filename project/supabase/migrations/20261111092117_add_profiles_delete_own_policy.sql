/*
# Let members delete their own profile

1. Security changes
- Adds a delete rule on profiles so a signed-in member can delete only the profile whose id matches their own account.
- Signed-in users already have the delete privilege on profiles from the admin update, so no new grant is needed.

2. Effects of deleting a profile
- The profile's likes and messages are removed automatically by the existing cascade rules.
- The member's login account is not deleted; they can create a new profile later.

3. Notes
- Safe to re-run: the policy is dropped and recreated.
*/

DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE
TO authenticated
USING (auth.uid() = id);

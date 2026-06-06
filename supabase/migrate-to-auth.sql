-- Run this in Supabase Dashboard > SQL Editor
-- Migrates from device_id to user_id (auth-based ownership)

-- Step 1: Add user_id column to both tables
alter table habits add column user_id uuid references auth.users(id);
alter table entries add column user_id uuid references auth.users(id);

-- Step 2: After you sign in with Google for the first time, run this to
-- migrate your existing data. Replace YOUR_USER_ID with your actual auth user ID
-- (visible in Supabase Dashboard > Authentication > Users).
--
-- UPDATE habits SET user_id = 'YOUR_USER_ID' WHERE device_id IS NOT NULL AND user_id IS NULL;
-- UPDATE entries SET user_id = 'YOUR_USER_ID' WHERE device_id IS NOT NULL AND user_id IS NULL;

-- Step 3: Once data is migrated, make user_id required
-- ALTER TABLE habits ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE entries ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Drop old device_id column and indexes
-- DROP INDEX IF EXISTS idx_habits_device;
-- DROP INDEX IF EXISTS idx_entries_device;
-- ALTER TABLE habits DROP COLUMN device_id;
-- ALTER TABLE entries DROP COLUMN device_id;

-- Step 5: Add new indexes
CREATE INDEX IF NOT EXISTS idx_habits_user ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_entries_user ON entries(user_id);

-- Step 6: Replace open RLS policies with auth-based ones
DROP POLICY IF EXISTS "Allow all access to habits" ON habits;
DROP POLICY IF EXISTS "Allow all access to entries" ON entries;

CREATE POLICY "Users access own habits" ON habits
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users access own entries" ON entries
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

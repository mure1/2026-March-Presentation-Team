-- Up Migration
ALTER TABLE mood_records
  ADD COLUMN IF NOT EXISTS memo TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS record_date DATE;

-- 既存行がある場合は recorded_at の日本時間の日付で補完する
UPDATE mood_records
   SET record_date = (recorded_at AT TIME ZONE 'Asia/Tokyo')::date
 WHERE record_date IS NULL;

-- 同一ユーザー・同日の重複行がある場合は最新（id最大）のみ残す
DELETE FROM mood_records a
 USING mood_records b
 WHERE a.user_id = b.user_id
   AND a.record_date = b.record_date
   AND a.id < b.id;

ALTER TABLE mood_records
  ALTER COLUMN record_date SET NOT NULL,
  ALTER COLUMN record_date SET DEFAULT (now() AT TIME ZONE 'Asia/Tokyo')::date;

ALTER TABLE mood_records
  ADD CONSTRAINT mood_records_user_date_key UNIQUE (user_id, record_date);

-- Down Migration
ALTER TABLE mood_records
  DROP CONSTRAINT IF EXISTS mood_records_user_date_key;

ALTER TABLE mood_records
  ALTER COLUMN record_date DROP DEFAULT,
  ALTER COLUMN record_date DROP NOT NULL;

ALTER TABLE mood_records
  DROP COLUMN IF EXISTS record_date,
  DROP COLUMN IF EXISTS memo;

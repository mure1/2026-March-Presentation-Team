import { requireApiMember } from '../../lib/auth';
import { pool } from '../../lib/db';
import { isMoodId, todayJstDateStr, type MoodId } from '../../lib/moods';

const MAX_MEMO_LENGTH = 500;

type MoodRow = {
  record_date: string; // 'YYYY-MM-DD'
  mood: MoodId;
  memo: string;
  recorded_at: Date | string;
};

const toDto = (r: MoodRow) => ({
  date: r.record_date,
  mood: r.mood,
  memo: r.memo,
  recordedAt: r.recorded_at instanceof Date ? r.recorded_at.toISOString() : String(r.recorded_at),
});

export async function GET() {
  const auth = await requireApiMember();
  if ('error' in auth) return auth.error;

  const { rows } = await pool.query<MoodRow>(
    `SELECT
       to_char(record_date, 'YYYY-MM-DD') AS record_date,
       mood,
       memo,
       recorded_at
     FROM mood_records
     WHERE user_id = $1
     ORDER BY record_date`,
    [auth.user.id]
  );

  const moods = rows.map(toDto);
  const today = todayJstDateStr();
  const todayRecord = moods.find((m) => m.date === today) ?? null;

  return Response.json({ moods, todayRecord });
}

export async function POST(request: Request) {
  const auth = await requireApiMember();
  if ('error' in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const mood = typeof body?.mood === 'string' ? body.mood.trim() : '';
  const memo = typeof body?.memo === 'string' ? body.memo.trim() : '';

  if (!isMoodId(mood)) {
    return Response.json({ error: '気持ちを選択してください' }, { status: 400 });
  }
  if (memo.length > MAX_MEMO_LENGTH) {
    return Response.json(
      { error: `ひとことメモは${MAX_MEMO_LENGTH}文字以内で入力してください` },
      { status: 400 }
    );
  }

  // 日付はサーバ側（日本時間）の当日で確定し、同日の記録があれば上書き更新する
  const { rows } = await pool.query<MoodRow>(
    `INSERT INTO mood_records (user_id, record_date, mood, memo, recorded_at)
     VALUES ($1, (now() AT TIME ZONE 'Asia/Tokyo')::date, $2, $3, now())
     ON CONFLICT (user_id, record_date) DO UPDATE SET
       mood = EXCLUDED.mood,
       memo = EXCLUDED.memo,
       recorded_at = now()
     RETURNING
       to_char(record_date, 'YYYY-MM-DD') AS record_date,
       mood,
       memo,
       recorded_at`,
    [auth.user.id, mood, memo]
  );

  return Response.json({ record: toDto(rows[0]) });
}

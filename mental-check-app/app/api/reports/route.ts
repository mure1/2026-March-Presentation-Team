import { pool } from '../../lib/db';
import { requireApiMember } from '../../lib/auth';
import { mailConfigured, sendMail } from '../../lib/mail';

const MOOD_LABELS: Record<string, string> = {
  very_good: 'とても良い',
  good: '良い',
  normal: 'ふつう',
  tired: '少し疲れた',
  hard: 'つらい',
};

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

type ReportRow = {
  report_date: string; // 'YYYY-MM-DD'
  mood: string;
  work_time: string;
  goal_eval: string;
  good_point: string;
  issue_point: string;
  other_note: string;
};

const toDto = (r: ReportRow) => ({
  date: r.report_date,
  mood: r.mood,
  workTime: r.work_time,
  goalEval: r.goal_eval,
  goodPoint: r.good_point,
  issuePoint: r.issue_point,
  otherNote: r.other_note,
});

const SELECT = `SELECT to_char(report_date, 'YYYY-MM-DD') AS report_date,
  mood, work_time, goal_eval, good_point, issue_point, other_note
  FROM daily_reports`;

export async function GET() {
  const auth = await requireApiMember();
  if ('error' in auth) return auth.error;
  const userId = auth.user.id;
  const { rows } = await pool.query(`${SELECT} WHERE user_id = $1 ORDER BY report_date`, [userId]);
  return Response.json({ reports: rows.map(toDto) });
}

export async function POST(request: Request) {
  const auth = await requireApiMember();
  if ('error' in auth) return auth.error;
  const body = await request.json().catch(() => null);
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const mood = str(body?.mood);
  const workTime = str(body?.workTime);
  const goalEval = str(body?.goalEval);
  if (!mood || !workTime || !goalEval) {
    return Response.json({ error: 'mood, workTime, goalEval は必須です' }, { status: 400 });
  }

  const userId = auth.user.id;
  // 日付はサーバ側（日本時間）の当日で確定する
  const { rows } = await pool.query(
    `INSERT INTO daily_reports
       (user_id, report_date, mood, work_time, goal_eval, good_point, issue_point, other_note)
     VALUES ($1, (now() AT TIME ZONE 'Asia/Tokyo')::date, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id, report_date) DO UPDATE SET
       mood = EXCLUDED.mood, work_time = EXCLUDED.work_time, goal_eval = EXCLUDED.goal_eval,
       good_point = EXCLUDED.good_point, issue_point = EXCLUDED.issue_point,
       other_note = EXCLUDED.other_note
     RETURNING to_char(report_date, 'YYYY-MM-DD') AS report_date,
       mood, work_time, goal_eval, good_point, issue_point, other_note`,
    [userId, mood, workTime, goalEval, str(body?.goodPoint), str(body?.issuePoint), str(body?.otherNote)]
  );
  const report = toDto(rows[0]);

  // メール失敗でも保存は成功扱い（ログに残す）
  let mailSent = false;
  try {
    // 宛先は所属先のリーダー。所属なしの人の分だけ LEADER_EMAIL（任意）に送る
    const leader = await pool.query('SELECT email FROM users WHERE id = $1', [auth.user.leaderId]);
    const to: string | undefined = leader.rows[0]?.email ?? process.env.LEADER_EMAIL;
    if (!mailConfigured() || !to) {
      console.warn('メールの設定または宛先がないため、日報メールを送りませんでした');
      return Response.json({ report, mailSent }, { status: 201 });
    }
    // サーバーの時刻設定（公開先は UTC）に左右されないよう、日付だけを UTC として扱う
    const d = new Date(`${report.date}T00:00:00Z`);
    const label = `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WEEK[d.getUTCDay()]}）`;
    await sendMail({
      to,
      subject: `【こころ日和】${auth.user.name}さんの日報（${label}）`,
      text: [
        `${auth.user.name}さんから日報が届きました。`,
        '',
        `日付: ${label}`,
        `今日の気持ち: ${MOOD_LABELS[report.mood] ?? report.mood}`,
        `実働時間: ${report.workTime}`,
        `目標の達成: ${report.goalEval}`,
        `良かったこと: ${report.goodPoint || '（記入なし）'}`,
        `困りごと: ${report.issuePoint || '（記入なし）'}`,
        `その他: ${report.otherNote || '（記入なし）'}`,
      ].join('\n'),
    });
    mailSent = true;
  } catch (e) {
    console.error('リーダーへのメール送信に失敗しました', e);
  }

  return Response.json({ report, mailSent }, { status: 201 });
}

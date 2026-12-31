import { Suspense } from 'react';
import { CalendarCheck2, ChevronRight, Clock, MessageCircleHeart, Users } from 'lucide-react';
import MoodFaceIcon from '../components/mood-face-icon';
import { requirePageUser } from '../lib/auth';
import { pool } from '../lib/db';
import { formatJstRecordedLabel, getMoodMeta, needsFollowUp } from '../lib/moods';
import { ROLE_LABELS, type Role } from '../lib/roles';

export default function MembersPage() {
  return (
    <Suspense fallback={null}>
      <MembersList />
    </Suspense>
  );
}

type Row = {
  id: number;
  name: string;
  role: Role;
  email: string;
  latest_mood: string | null;
  latest_memo: string | null;
  latest_recorded_at: Date | string | null;
  latest_record_date: string | null;
};

const ROLE_BADGE: Record<Role, string> = {
  superuser: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
  leader: 'bg-blue-50 text-blue-700 border border-blue-200/80',
  member: 'bg-slate-100 text-slate-600 border border-slate-200/80',
};

const ROLE_AVATAR: Record<Role, string> = {
  superuser: 'bg-indigo-100/80 text-indigo-700 border border-indigo-200/80',
  leader: 'bg-blue-100/80 text-blue-700 border border-blue-200/80',
  member: 'bg-slate-100 text-slate-700 border border-slate-200/80',
};

const CARD_SURFACE = 'bg-white rounded-2xl border border-slate-200/80 shadow-sm';

// 仕様書の「メンバー一覧」。担当メンバー（所属先が自分の人）と最新の気持ち記録を並べる。
// 提出率の集計は今後実装予定。
async function MembersList() {
  const me = await requirePageUser(['leader']);
  const { rows } = await pool.query<Row>(
    `SELECT
       u.id,
       u.name,
       u.role,
       u.email,
       m.mood AS latest_mood,
       m.memo AS latest_memo,
       m.recorded_at AS latest_recorded_at,
       to_char(m.record_date, 'YYYY-MM-DD') AS latest_record_date
     FROM users u
     LEFT JOIN LATERAL (
       SELECT mood, memo, recorded_at, record_date
       FROM mood_records
       WHERE user_id = u.id
       ORDER BY record_date DESC, recorded_at DESC
       LIMIT 1
     ) m ON true
     WHERE u.leader_id = $1
     ORDER BY u.id`,
    [me.id]
  );

  const followUpCount = rows.filter((u) => needsFollowUp(u.latest_mood)).length;

  return (
    <div className="max-w-5xl mx-auto w-full space-y-7 sm:space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
        <div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-blue-50 text-blue-700 border border-blue-200/80 mb-3">
            {me.role === 'superuser'
              ? '管理者用マネジメントダッシュボード'
              : 'リーダー用マネジメントダッシュボード'}
          </span>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-slate-900 leading-tight">
            メンバー一覧
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            {me.role === 'superuser' ? '全員を表示しています。' : 'あなたが担当しているメンバーです。'}
          </p>
        </div>
      </header>

      <section aria-label="サマリー" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div
          className={`${CARD_SURFACE} p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md hover:shadow-blue-950/5`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold tracking-wide text-slate-600 pt-1">担当メンバー</p>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-3xl sm:text-[36px] font-extrabold tracking-[-0.03em] text-slate-900 leading-none tabular-nums">
              {rows.length}
              <span className="text-sm font-semibold text-slate-500 ml-1.5 tracking-normal">人</span>
            </p>
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              {me.role === 'superuser'
                ? '現在表示されているメンバーの合計です'
                : '現在あなたが担当しているメンバーの合計です'}
            </p>
          </div>
        </div>

        <div
          className={`rounded-2xl shadow-sm p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
            followUpCount > 0
              ? 'bg-rose-50/40 border border-rose-200 hover:border-rose-300 hover:shadow-rose-950/10'
              : 'bg-white border border-slate-200/80 hover:border-rose-200 hover:shadow-rose-950/5'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold tracking-wide text-slate-600 pt-1">声をかけたいメンバー</p>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                followUpCount > 0
                  ? 'bg-rose-100 text-rose-600 border-rose-200'
                  : 'bg-rose-50 text-rose-500 border-rose-200/70'
              }`}
            >
              <MessageCircleHeart className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              <p
                className={`text-3xl sm:text-[36px] font-extrabold tracking-[-0.03em] leading-none tabular-nums ${
                  followUpCount > 0 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {followUpCount}
                <span
                  className={`text-sm font-semibold ml-1.5 tracking-normal ${
                    followUpCount > 0 ? 'text-rose-500' : 'text-slate-500'
                  }`}
                >
                  人
                </span>
              </p>
              {followUpCount > 0 ? (
                <span className="text-[10px] font-semibold text-rose-700 bg-rose-100 border border-rose-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                  フォロー候補あり
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                  該当なし
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              最新の気持ちが「少し疲れた」「つらい」の人数です
            </p>
          </div>
        </div>

        <div
          className={`${CARD_SURFACE} p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md hover:shadow-emerald-950/5`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold tracking-wide text-slate-600 pt-1">今週の提出率</p>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center gap-2.5">
              <p className="text-3xl sm:text-[36px] font-extrabold tracking-[-0.03em] text-slate-400 leading-none">
                —
              </p>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full whitespace-nowrap">
                準備中
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              気持ちの記録と日報の提出状況を表示します
            </p>
          </div>
        </div>
      </section>

      <section aria-label="メンバーリスト" className={`${CARD_SURFACE} overflow-hidden`}>
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-bold tracking-[-0.01em] text-slate-900">メンバー</h2>
            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full tabular-nums">
              {rows.length}名
            </span>
          </div>
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 hidden sm:inline pr-6">
            最新の気持ち
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center mx-auto mb-3.5">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold text-slate-700">担当メンバーはまだいません。</p>
            <p className="text-xs text-slate-500 mt-1.5">メンバーが追加されると、ここに一覧表示されます。</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((u) => {
              const moodMeta = getMoodMeta(u.latest_mood);
              const isFollowUp = needsFollowUp(u.latest_mood);
              const recordedIso =
                u.latest_recorded_at instanceof Date
                  ? u.latest_recorded_at.toISOString()
                  : u.latest_recorded_at;
              const recordedLabel =
                u.latest_record_date && recordedIso
                  ? formatJstRecordedLabel(u.latest_record_date, recordedIso)
                  : '';
              const trimmedMemo = u.latest_memo?.trim() ?? '';

              return (
                <li
                  key={u.id}
                  className={`group relative flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 sm:px-6 py-4 transition-all duration-200 hover:-translate-y-[1px] hover:z-10 ${
                    isFollowUp
                      ? 'bg-rose-50/25 shadow-[inset_3px_0_0_#e11d48] hover:bg-rose-50/50 hover:shadow-[inset_3px_0_0_#e11d48,0_4px_14px_rgba(225,29,72,0.08)]'
                      : 'bg-white hover:bg-blue-50/40 hover:shadow-[inset_3px_0_0_#2563eb,0_4px_14px_rgba(15,23,42,0.06)]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-full font-bold text-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${ROLE_AVATAR[u.role]}`}
                    >
                      {u.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-[15px] font-bold tracking-[-0.01em] text-slate-900 truncate">{u.name}</p>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap ${ROLE_BADGE[u.role]}`}
                        >
                          {ROLE_LABELS[u.role]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{u.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-center pl-[54px] sm:pl-0 shrink-0 max-w-full">
                    {moodMeta ? (
                      <div className="flex flex-col sm:items-end gap-1 min-w-0 max-w-full">
                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                          <MoodFaceIcon moodId={moodMeta.id} size={26} />
                          <span
                            className={`inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${moodMeta.badgeCls}`}
                          >
                            {moodMeta.label}
                          </span>
                          {recordedLabel && (
                            <span className="text-[11px] font-medium text-slate-400 tabular-nums whitespace-nowrap">
                              {recordedLabel}
                            </span>
                          )}
                        </div>
                        {trimmedMemo && (
                          <p
                            title={trimmedMemo}
                            className="text-xs text-slate-600 truncate max-w-[240px] sm:max-w-[280px]"
                          >
                            メモ：{trimmedMemo}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 bg-slate-100/90 border border-slate-200/80 px-3 py-1 rounded-full whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>まだ記録なし</span>
                      </span>
                    )}
                    <ChevronRight
                      className="hidden sm:block w-4 h-4 text-slate-300 shrink-0 transition-all duration-200 group-hover:text-blue-600 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

// クライアント・サーバー共通の気持ち（ムード）定義

export const MOOD_IDS = ['very_good', 'good', 'normal', 'tired', 'hard'] as const;
export type MoodId = (typeof MOOD_IDS)[number];

export const isMoodId = (v: string): v is MoodId =>
  (MOOD_IDS as readonly string[]).includes(v);

// リーダー画面の「声をかけたいメンバー」で集計する対象
export const NEEDS_FOLLOWUP_MOODS: readonly MoodId[] = ['tired', 'hard'];

export type MoodMeta = {
  id: MoodId;
  label: string;
  color: string;
  bgLight: string;
  borderLight: string;
  badgeCls: string;
};

export const MOODS: readonly MoodMeta[] = [
  {
    id: 'very_good',
    label: 'とても良い',
    color: '#059669',
    bgLight: '#ecfdf5',
    borderLight: '#a7f3d0',
    badgeCls: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  },
  {
    id: 'good',
    label: '良い',
    color: '#2563eb',
    bgLight: '#eff6ff',
    borderLight: '#bfdbfe',
    badgeCls: 'bg-blue-50 text-blue-700 border border-blue-200/80',
  },
  {
    id: 'normal',
    label: 'ふつう',
    color: '#64748b',
    bgLight: '#f8fafc',
    borderLight: '#cbd5e1',
    badgeCls: 'bg-slate-100 text-slate-600 border border-slate-200/80',
  },
  {
    id: 'tired',
    label: '少し疲れた',
    color: '#d97706',
    bgLight: '#fffbeb',
    borderLight: '#fde68a',
    badgeCls: 'bg-amber-50 text-amber-700 border border-amber-200/80',
  },
  {
    id: 'hard',
    label: 'つらい',
    color: '#e11d48',
    bgLight: '#fff1f2',
    borderLight: '#fecdd3',
    badgeCls: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  },
];

export const MOOD_MAP: Record<MoodId, MoodMeta> = {
  very_good: MOODS[0],
  good: MOODS[1],
  normal: MOODS[2],
  tired: MOODS[3],
  hard: MOODS[4],
};

export const getMoodMeta = (mood: string | null | undefined): MoodMeta | undefined =>
  mood && isMoodId(mood) ? MOOD_MAP[mood] : undefined;

export const needsFollowUp = (mood: string | null | undefined): boolean =>
  !!mood && isMoodId(mood) && NEEDS_FOLLOWUP_MOODS.includes(mood);

// ISO日時文字列を日本時間の「HH:mm」に整形する
export function formatJstTime(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

// 日本時間の今日の日付文字列 'YYYY-MM-DD'
export function todayJstDateStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

// 記録日時をリーダー画面向けに「今日 HH:mm」または「M/D HH:mm」（日本時間）で整形する
export function formatJstRecordedLabel(recordDate: string, recordedAtIso: string): string {
  const time = formatJstTime(recordedAtIso);
  if (recordDate === todayJstDateStr()) return `今日 ${time}`;
  const [, m, d] = recordDate.split('-').map(Number);
  return `${m}/${d} ${time}`;
}

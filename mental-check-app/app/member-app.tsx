'use client';

import React, { Suspense, useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import LogoutButton from './logout-button';
import MoodFaceIcon from './components/mood-face-icon';
import { formatJstTime, getMoodMeta, MOODS } from './lib/moods';
import { adminMenuTitle, adminNavFor } from './lib/nav';
import { ROLE_LABELS, type Role } from './lib/roles';
import {
  Home,
  PenLine,
  Calendar as CalendarIcon,
  Bell,
  Heart,
  Check,
  ChevronDown,
  Menu,
  X,
  Send,
  Sparkles,
} from 'lucide-react';

// 初期の過去記録データ（12月のカレンダー・履歴用）
const INITIAL_RECORDS = {
  1: { dateStr: '12/1 (火)', mood: 'normal', hasReport: false },
  2: {
    dateStr: '12/2 (水)',
    mood: 'good',
    hasReport: true,
    workTime: '8:00',
    goalEval: '達成できた',
    goodPoint: '新機能の設計レビューがスムーズに進んだ',
    issuePoint: '特になし',
  },
  3: { dateStr: '12/3 (木)', mood: 'normal', hasReport: false },
  7: { dateStr: '12/7 (月)', mood: 'normal', hasReport: false },
  8: { dateStr: '12/8 (火)', mood: 'good', hasReport: false },
  9: { dateStr: '12/9 (水)', mood: 'good', hasReport: false },
  10: { dateStr: '12/10 (木)', mood: 'good', hasReport: false },
  11: {
    dateStr: '12/11 (金)',
    mood: 'good',
    hasReport: true,
    workTime: '8:30',
    goalEval: '達成できた',
    goodPoint: '週次の振り返りでチーム内の認識を揃えられた',
    issuePoint: 'ドキュメント更新が後回しになりがち',
  },
  14: {
    dateStr: '12/14 (月)',
    mood: 'good',
    hasReport: true,
    workTime: '8:00',
    goalEval: 'おおむね達成',
    goodPoint: '午前中に集中して実装タスクを完了できた',
    issuePoint: 'テスト環境のビルドが少し重い',
  },
  15: {
    dateStr: '12/15 (火)',
    mood: 'normal',
    hasReport: true,
    workTime: '8:15',
    goalEval: 'おおむね達成',
    goodPoint: '他部署との調整が予定通りまとまった',
    issuePoint: 'タスクの見積もりが少し甘かった',
  },
  16: { dateStr: '12/16 (水)', mood: 'normal', hasReport: false },
  17: {
    dateStr: '12/17 (木)',
    mood: 'normal',
    hasReport: true,
    workTime: '8:00',
    goalEval: 'おおむね達成',
    goodPoint: '先輩に相談してすぐ解決できた',
    issuePoint: '打ち合わせが続いて集中時間が取れない',
  },
};

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// 日本時間の「今日」。年月日と曜日(0=日)を返す
const getTodayJst = () => {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
  };
};

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

// カレンダー1日分の記録
type DayRecord = {
  dateStr: string;
  mood: string;
  hasReport: boolean;
  workTime?: string;
  goalEval?: string;
  goodPoint?: string;
  issuePoint?: string;
  otherNote?: string;
};

// /api/reports が返す日報
type Report = {
  date: string;
  mood: string;
  workTime: string;
  goalEval: string;
  goodPoint: string;
  issuePoint: string;
  otherNote: string;
};

type MemberUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  hasAdminMenu: boolean; // リーダー・スーパーユーザーならリーダーメニューも出す
};

const TAB_IDS = ['home', 'report', 'reflection', 'notifications'];

function App({ user, initialTab }: { user: MemberUser; initialTab: string }) {
  // 今日の日付（日本時間）
  const [today] = useState(getTodayJst);
  const currentMonthKey = monthKey(today.year, today.month);
  const todayLabel = `${today.month}月${today.day}日（${WEEKDAYS[today.weekday]}）`;

  // ナビゲーションタブ状態 ('home' | 'report' | 'reflection' | 'notifications')
  const [activeTab, setActiveTab] = useState(TAB_IDS.includes(initialTab) ? initialTab : 'home');
  // 管理者画面から /?tab=xxx で戻ってきたとき、前回開いていたタブではなく指定のタブを開く。
  // （この画面は非表示で保持されるため、再表示のたびに effect が走ることを利用する）
  useEffect(() => {
    setActiveTab(TAB_IDS.includes(initialTab) ? initialTab : 'home');
  }, [initialTab]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // トースト通知（alertの代わり）
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // 本日の状態（画面上の選択状態と、DBに保存済みの状態を分けて管理する）
  const [todayMood, setTodayMood] = useState<string>('');
  const [savedMoodRecord, setSavedMoodRecord] = useState<{
    date: string;
    mood: string;
    memo: string;
    recordedAt: string;
  } | null>(null);
  const [quickMemo, setQuickMemo] = useState('');
  const [savingMood, setSavingMood] = useState(false);

  const recordedTime = savedMoodRecord ? formatJstTime(savedMoodRecord.recordedAt) : '';
  const savedQuickMemo = savedMoodRecord?.memo ?? '';

  // リーダーからの質問と回答状態
  const [leaderAnswer, setLeaderAnswer] = useState<string | null>(null);
  const unreadQuestionCount = leaderAnswer ? 0 : 1;

  // 日報フォームの状態
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [breakMinutes, setBreakMinutes] = useState<number | string>(60);
  const [goalEval, setGoalEval] = useState('');
  const [goodPoint, setGoodPoint] = useState('');
  const [issuePoint, setIssuePoint] = useState('');
  const [otherNote, setOtherNote] = useState('');
  const [todayReportSubmitted, setTodayReportSubmitted] = useState(false);

  // 過去の記録データ（今日の記録も動的にマージしてふりかえりに反映）
  const [records, setRecords] = useState<Record<string, DayRecord>>(() =>
    // デモ用の過去データは2026年12月のみ。今日より前の日だけ表示する
    today.year === 2026 && today.month === 12
      ? Object.fromEntries(
          Object.entries(INITIAL_RECORDS).filter(([day]) => Number(day) < today.day)
        )
      : {}
  );

  // カレンダーで選択された日付の詳細モーダル表示用
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  // 通知設定の状態（キャプチャ再現）
  const [receiveNotifications, setReceiveNotifications] = useState(true);
  const [notifTimes, setNotifTimes] = useState([
    { id: 1, time: '09:30', enabled: true },
    { id: 2, time: '17:45', enabled: true },
  ]);
  const [notifDays, setNotifDays] = useState(['月', '火', '水', '木', '金']);
  const [showNotifPreview, setShowNotifPreview] = useState(true);

  const handleAddNotifTime = () => {
    const newId = Date.now();
    setNotifTimes((prev) => [...prev, { id: newId, time: '12:00', enabled: true }]);
  };

  const handleToggleNotifTime = (id: number) => {
    setNotifTimes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleChangeNotifTime = (id: number, newTime: string) => {
    setNotifTimes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, time: newTime } : item))
    );
  };

  const handleDeleteNotifTime = (id: number) => {
    setNotifTimes((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleNotifDay = (day: string) => {
    setNotifDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // 実働時間の自動計算
  const actualWorkHoursText = useMemo(() => {
    if (!startTime || !endTime) return '0:00';
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const totalMins = eh * 60 + em - (sh * 60 + sm) - (Number(breakMinutes) || 0);
    if (totalMins <= 0) return '0:00';
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${h}:${m.toString().padStart(2, '0')}`;
  }, [startTime, endTime, breakMinutes]);

  // 気持ちアイコン押下時は画面上の選択状態だけを切り替える（API通信・DB保存はしない）
  const handleSelectMood = (moodId: string) => {
    setTodayMood(moodId);
  };

  // 「メモを残す」ボタン押下時のみ API を呼び出し、気持ちとメモをDBに保存する
  const handleSaveMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!todayMood) {
      showToast('いまの気持ちを選んでください');
      return;
    }
    if (savingMood) return;
    setSavingMood(true);
    try {
      const res = await fetch('/api/moods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood: todayMood, memo: quickMemo }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.record) {
        showToast(data?.error ?? '記録の保存に失敗しました。もう一度お試しください');
        return;
      }
      const record = data.record as { date: string; mood: string; memo: string; recordedAt: string };
      setSavedMoodRecord(record);
      setTodayMood(record.mood);
      setQuickMemo(record.memo);

      const [, mo, d] = record.date.split('-').map(Number);
      const wd = WEEKDAYS[new Date(`${record.date}T00:00:00+09:00`).getDay()];
      setRecords((prev) => {
        const existing = prev[d];
        return {
          ...prev,
          [d]: existing?.hasReport
            ? { ...existing, mood: record.mood }
            : { dateStr: `${mo}/${d} (${wd})`, mood: record.mood, hasReport: false },
        };
      });

      const label = getMoodMeta(record.mood)?.label ?? record.mood;
      showToast(`「${label}」を記録しました`);
    } catch (err) {
      console.error('気持ちの保存に失敗しました', err);
      showToast('通信に失敗しました。もう一度お試しください');
    } finally {
      setSavingMood(false);
    }
  };

  // リーダーからの質問に回答
  const handleAnswerQuestion = (choice: string) => {
    setLeaderAnswer(choice);
    showToast(`「${choice}」と回答しました。リーダー画面に届きます`);
  };

  // DBの日報レコードを、カレンダー用の records 形式（日付の「日」をキー）に変換
  const toRecordEntry = (r: Report): [number, DayRecord] => {
    const [, m, d] = r.date.split('-').map(Number);
    const wd = WEEKDAYS[new Date(`${r.date}T00:00:00+09:00`).getDay()];
    return [
      d,
      {
        dateStr: `${m}/${d} (${wd})`,
        mood: r.mood,
        hasReport: true,
        workTime: r.workTime,
        goalEval: r.goalEval,
        goodPoint: r.goodPoint || '（記入なし）',
        issuePoint: r.issuePoint || '（記入なし）',
        otherNote: r.otherNote,
      },
    ];
  };

  // 初回表示時にDBから日報履歴と気持ち記録を取得
  useEffect(() => {
    fetch('/api/reports')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then(({ reports }: { reports: Report[] }) => {
        const thisMonth = reports.filter((r) => r.date.startsWith(currentMonthKey));
        setRecords((prev) => ({ ...prev, ...Object.fromEntries(thisMonth.map(toRecordEntry)) }));
      })
      .catch((e) => console.error('日報履歴の取得に失敗しました', e));

    fetch('/api/moods')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then(({ moods, todayRecord }) => {
        const thisMonthMoods = moods.filter((m: { date: string }) => m.date.startsWith(currentMonthKey));
        setRecords((prev) => {
          const next = { ...prev };
          for (const m of thisMonthMoods) {
            const [, mo, d] = m.date.split('-').map(Number);
            const wd = WEEKDAYS[new Date(`${m.date}T00:00:00+09:00`).getDay()];
            const existing = next[d];
            if (existing?.hasReport) {
              next[d] = { ...existing, mood: m.mood };
            } else {
              next[d] = { dateStr: `${mo}/${d} (${wd})`, mood: m.mood, hasReport: false };
            }
          }
          return next;
        });
        if (todayRecord) {
          setSavedMoodRecord(todayRecord);
          setTodayMood(todayRecord.mood);
          setQuickMemo(todayRecord.memo);
        }
      })
      .catch((e) => console.error('気持ち履歴の取得に失敗しました', e));
  }, [currentMonthKey]);

  // 日報送信処理（DB保存 + リーダーへメール送信）
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood: todayMood || savedMoodRecord?.mood || 'normal',
          workTime: actualWorkHoursText,
          goalEval: goalEval || '未選択',
          goodPoint,
          issuePoint,
          otherNote,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { report, mailSent } = await res.json();
      const [day, entry] = toRecordEntry(report);
      setRecords((prev) => ({ ...prev, [day]: entry }));
      setTodayReportSubmitted(true);
      showToast(
        mailSent
          ? '今日の日報を保存し、リーダーにメールしました！'
          : '日報を保存しました（リーダーへのメールは送れませんでした）'
      );
      setActiveTab('reflection');
    } catch (err) {
      console.error(err);
      showToast('日報の送信に失敗しました。もう一度お試しください');
    }
  };

  // ふりかえり用の集計（保存済みの記録のみ反映）。記録は当月分のみ保持している
  const isCurrentMonth = selectedMonth === currentMonthKey;
  const allMonthRecords = useMemo((): Record<string, DayRecord> => {
    if (!isCurrentMonth) return {};
    if (records[today.day]) return records;
    if (!savedMoodRecord) return records;
    return {
      ...records,
      [today.day]: {
        dateStr: `${today.month}/${today.day} (${WEEKDAYS[today.weekday]})`,
        mood: savedMoodRecord.mood,
        hasReport: false,
      },
    };
  }, [records, savedMoodRecord, isCurrentMonth, today]);

  const recordedDaysCount = Object.keys(allMonthRecords).length;
  const reportedDaysCount = Object.values(allMonthRecords).filter((r) => r.hasReport).length;

  // カレンダー生成（選択中の月）
  const calendarCells = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = Array(firstWeekday).fill(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [selectedMonth]);

  // 月の選択肢（当月と前月）
  const monthOptions = useMemo(() => {
    const prev = new Date(Date.UTC(today.year, today.month - 2, 1));
    return [
      { value: currentMonthKey, label: `${today.year}年${today.month}月` },
      {
        value: monthKey(prev.getUTCFullYear(), prev.getUTCMonth() + 1),
        label: `${prev.getUTCFullYear()}年${prev.getUTCMonth() + 1}月`,
      },
    ];
  }, [today, currentMonthKey]);

  // ホームの「最近の気持ち」用：今日までの直近6日 + 今日
  const recentDaysStrip = useMemo(() => {
    const items: { label: string; mood?: string; isToday: boolean }[] = [];
    for (let i = 6; i >= 1; i--) {
      const d = new Date(Date.UTC(today.year, today.month - 1, today.day - i));
      const sameMonth = d.getUTCFullYear() === today.year && d.getUTCMonth() + 1 === today.month;
      items.push({
        label: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`,
        mood: sameMonth ? records[d.getUTCDate()]?.mood : undefined,
        isToday: false,
      });
    }
    return items;
  }, [today, records]);

  // 最近の記録リスト（降順）
  const recentRecordList = useMemo(() => {
    return Object.entries(allMonthRecords)
      .map(([day, data]) => ({ day: Number(day), ...data }))
      .sort((a, b) => b.day - a.day);
  }, [allMonthRecords]);

  // サイドバー項目
  const navItems = [
    { id: 'home', label: 'ホーム', icon: Home, badge: unreadQuestionCount },
    { id: 'report', label: '日報', icon: PenLine },
    { id: 'reflection', label: 'ふりかえり', icon: CalendarIcon },
    { id: 'notifications', label: '通知設定', icon: Bell },
  ];

  const currentMoodObj = getMoodMeta(todayMood);
  const savedMoodMeta = getMoodMeta(savedMoodRecord?.mood);
  const hasUnsavedMoodChanges =
    !!savedMoodRecord &&
    (todayMood !== savedMoodRecord.mood || quickMemo.trim() !== savedMoodRecord.memo);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f0f4f9] text-slate-900 font-sans antialiased selection:bg-blue-100">
      {/* トースト通知 */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-fade-in">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* モバイル用ヘッダー */}
      <header className="md:hidden flex items-center justify-between bg-[#0b192c] border-b border-slate-800/80 text-white px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-sm shadow-blue-950/40">
            <Heart className="w-4 h-4 fill-current" />
          </div>
          <span className="font-bold text-base tracking-tight text-white">こころ日和</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          aria-label="メニューを開く"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* モバイル用ドロワーメニュー */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-20 bg-slate-950/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-64 h-full bg-gradient-to-b from-[#0b192c] via-[#0d1f38] to-[#0f172a] border-r border-slate-800/80 p-4 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center gap-2.5 px-2 py-3 mb-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-sm shadow-blue-950/50">
                  <Heart className="w-4 h-4 fill-current" />
                </div>
                <span className="font-bold text-base text-white">こころ日和</span>
              </div>
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-md shadow-blue-950/40'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                        {item.label}
                      </span>
                      {(item.badge ?? 0) > 0 && (
                        <span
                          className={`w-5 h-5 rounded-full text-xs flex items-center justify-center font-semibold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-indigo-500 text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              {user.hasAdminMenu && (
                <>
                  <p className="px-3.5 mt-6 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">{adminMenuTitle(user.role)}</p>
                  <nav className="space-y-1.5" aria-label={adminMenuTitle(user.role)}>
                    {adminNavFor(user.role).map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                      >
                        <Icon className="w-4 h-4 text-slate-400" />
                        {label}
                      </Link>
                    ))}
                  </nav>
                </>
              )}
            </div>

            <div className="border-t border-white/10 pt-4 flex items-center gap-3 px-2">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500/25 to-cyan-400/25 border border-cyan-400/30 text-cyan-200 font-semibold text-sm flex items-center justify-center shrink-0">
                {user.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{user.name}</div>
                <div className="text-xs text-slate-400">{ROLE_LABELS[user.role]}</div>
                <LogoutButton variant="dark" className="mt-1.5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* デスクトップ用左サイドバー */}
      <aside className="hidden md:flex md:w-60 lg:w-64 bg-gradient-to-b from-[#0b192c] via-[#0d1f38] to-[#0f172a] border-r border-slate-800/80 flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div className="p-5 overflow-y-auto">
          {/* ブランドロゴ */}
          <div className="flex items-center gap-2.5 px-2 mb-7">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-sm shadow-blue-950/50">
              <Heart className="w-4 h-4 fill-current" />
            </div>
            <span className="font-bold text-[15px] tracking-wide text-white">こころ日和</span>
          </div>

          {/* ナビゲーション */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-md shadow-blue-950/40'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    {item.label}
                  </span>
                  {(item.badge ?? 0) > 0 && (
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-bold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-indigo-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {user.hasAdminMenu && (
            <>
              <p className="px-3.5 mt-7 mb-2 text-[11px] font-semibold tracking-wider text-slate-400">{adminMenuTitle(user.role)}</p>
              <nav className="space-y-1.5" aria-label={adminMenuTitle(user.role)}>
                {adminNavFor(user.role).map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Icon className="w-4 h-4 text-slate-400" />
                    {label}
                  </Link>
                ))}
              </nav>
            </>
          )}
        </div>

        {/* ユーザープロフィール（下部固定） */}
        <div className="p-4 border-t border-white/10 bg-[#081322]/40">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500/25 to-cyan-400/25 border border-cyan-400/30 text-cyan-200 font-semibold text-sm flex items-center justify-center shrink-0">
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400">{ROLE_LABELS[user.role]}</p>
              <LogoutButton variant="dark" className="mt-1.5" />
            </div>
          </div>
        </div>
      </aside>

      {/* メインコンテンツエリア */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
        <div className="max-w-3xl mx-auto">
          {/* =========================================================
              1. ホーム画面
          ========================================================= */}
          {activeTab === 'home' && (
            <div className="space-y-5">
              {/* ヘッダー挨拶 */}
              <div className="mb-2">
                <p className="text-xs font-semibold tracking-wide text-slate-500 mb-1.5">{todayLabel}</p>
                <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-[-0.02em] leading-tight">
                  おつかれさまです、さくらさん
                </h1>
              </div>

              {/* いまの気持ち選択カード */}
              <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-sm border border-slate-200/80">
                <div className="text-center mb-5">
                  <h2 className="text-base font-bold text-slate-900">
                    いまの気持ちは、どれに近いですか？
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    気持ちを選んで「メモを残す」を押すと記録できます。メモは空欄でも大丈夫。
                  </p>
                </div>

                {/* 5段階の表情ボタン */}
                <div className="grid grid-cols-5 gap-2 sm:gap-3.5 mb-5">
                  {MOODS.map((mood) => {
                    const isSelected = todayMood === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectMood(mood.id)}
                        style={{
                          backgroundColor: isSelected ? mood.bgLight : '#f8fafc',
                          borderColor: isSelected ? mood.color : 'transparent',
                        }}
                        className={`flex flex-col items-center justify-center py-3.5 sm:py-4 px-1 rounded-2xl border-2 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] ${
                          isSelected ? 'shadow-xs' : 'hover:bg-slate-100/90'
                        }`}
                      >
                        <MoodFaceIcon moodId={mood.id} size={38} active={true} />
                        <span
                          className={`mt-2 text-[11px] sm:text-xs font-semibold tracking-tight ${
                            isSelected ? 'text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          {mood.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 記録状態フィードバック＋ひとことメモ入力枠 */}
                <div className="bg-blue-50/80 border border-blue-100 rounded-xl p-4 sm:p-5 transition-all">
                  <div className="mb-3">
                    {!savedMoodRecord && !currentMoodObj ? (
                      <>
                        <p className="text-xs sm:text-sm font-bold text-blue-900">
                          気持ちを選んで「メモを残す」を押してください
                        </p>
                        <p className="text-xs text-blue-700/80 mt-0.5">
                          アイコンを押しただけでは保存されません。ひとことメモは空欄でも大丈夫です。
                        </p>
                      </>
                    ) : currentMoodObj && (!savedMoodRecord || hasUnsavedMoodChanges) ? (
                      <>
                        <p className="text-xs sm:text-sm font-bold text-blue-900">
                          「{currentMoodObj.label}」を選択中です（まだ保存されていません）
                        </p>
                        <p className="text-xs text-blue-700/80 mt-0.5">
                          「メモを残す」を押すと記録が保存されます。メモは空欄でも大丈夫です。
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs sm:text-sm font-bold text-blue-900">
                          「{savedMoodMeta?.label}」を記録しました（{recordedTime}）
                        </p>
                        <p className="text-xs text-blue-700/80 mt-0.5">
                          記録ありがとうございます。変更したい場合は選び直して「メモを残す」を押してください。
                        </p>
                      </>
                    )}
                  </div>

                  <form onSubmit={handleSaveMemo} className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={quickMemo}
                      onChange={(e) => setQuickMemo(e.target.value)}
                      maxLength={500}
                      placeholder="ひとことメモ（任意・空欄でも保存できます）"
                      className="flex-1 bg-white border border-blue-200/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                      type="submit"
                      disabled={savingMood || !todayMood}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-sm transition-colors shrink-0 cursor-pointer"
                    >
                      {savingMood ? '保存中…' : 'メモを残す'}
                    </button>
                  </form>

                  {savedMoodRecord && (savedQuickMemo || hasUnsavedMoodChanges) && (
                    <div className="mt-2.5 text-xs text-blue-900 bg-white/80 border border-blue-200/60 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                      <span className="truncate">
                        {savedQuickMemo
                          ? `保存済みメモ：「${savedQuickMemo}」`
                          : `本日の保存済み：「${savedMoodMeta?.label}」（${recordedTime}）`}
                      </span>
                      <span className="text-[11px] font-medium text-blue-600 shrink-0">リーダーに共有中</span>
                    </div>
                  )}
                </div>

                <p className="text-center text-[11px] text-slate-400 mt-4">
                  記録はあなたとリーダーだけが見られます。気持ちは何度でも変えられます。
                </p>
              </section>

              {/* リーダーからの質問カード */}
              <section className="bg-gradient-to-br from-indigo-50/90 to-blue-50/70 rounded-2xl p-5 sm:p-6 border border-indigo-200/70 shadow-sm">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="inline-block bg-white text-indigo-700 border border-indigo-200/70 text-[11px] font-bold px-3 py-1 rounded-full shadow-2xs">
                    リーダーからの質問
                  </span>
                  {leaderAnswer && (
                    <span className="text-xs font-semibold text-indigo-700 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> 回答済み（リーダー画面に反映）
                    </span>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-3.5">
                  最近、ほっとできた瞬間はありましたか？
                </h3>

                <div className="flex flex-wrap gap-2.5 mb-3">
                  {['あった', '少しだけ', 'あまりない'].map((option) => {
                    const isPicked = leaderAnswer === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleAnswerQuestion(option)}
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                          isPicked
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white text-slate-700 hover:bg-indigo-50/80 border border-indigo-200/80'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-indigo-700/70">答えられるときで大丈夫です。</p>
              </section>

              {/* 最近の気持ち（直近7日分） */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900">最近の気持ち</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reflection')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                  >
                    ふりかえる
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
                  {[
                    ...recentDaysStrip,
                    { label: '今日', mood: savedMoodRecord?.mood ?? records[today.day]?.mood, isToday: true },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col items-center py-2.5 px-1 rounded-xl ${
                        item.isToday ? 'bg-blue-50 ring-1 ring-blue-200' : ''
                      }`}
                    >
                      {item.mood ? (
                        <MoodFaceIcon moodId={item.mood} size={30} />
                      ) : (
                        <div className="w-[30px] h-[30px] rounded-full border-2 border-dashed border-slate-200" />
                      )}
                      <span
                        className={`mt-1.5 text-[11px] ${
                          item.isToday ? 'font-bold text-blue-700' : 'text-slate-500'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 日報を書く誘導バナー */}
              <section className="bg-white rounded-2xl p-5 sm:px-6 sm:py-5 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">日報を書く</h3>
                    <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                      任意
                    </span>
                    {todayReportSubmitted && (
                      <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 px-2 py-0.5 rounded-md">
                        本日送信済み
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    書きたいことがある日だけでも大丈夫です。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="px-5 py-2.5 rounded-xl border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                >
                  {todayReportSubmitted ? '日報を編集する' : '日報を書く'}
                </button>
              </section>
            </div>
          )}

          {/* =========================================================
              2. 日報画面
          ========================================================= */}
          {activeTab === 'report' && (
            <form onSubmit={handleSubmitReport} className="space-y-5">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 mb-1.5">{todayLabel}</p>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-slate-900 leading-tight">今日の日報</h1>
                <p className="text-sm text-slate-500 mt-1">書ける項目だけで大丈夫です。</p>
              </div>

              {/* いまの気持ち */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-bold text-slate-900 mb-3.5">いまの気持ち</h2>
                <div className="grid grid-cols-5 gap-2 sm:gap-3">
                  {MOODS.map((mood) => {
                    const isSelected = todayMood === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => setTodayMood(mood.id)}
                        style={{
                          backgroundColor: isSelected ? mood.bgLight : '#f8fafc',
                          borderColor: isSelected ? mood.color : 'transparent',
                        }}
                        className="flex flex-col items-center justify-center py-3 px-1 rounded-2xl border-2 transition-all cursor-pointer"
                      >
                        <MoodFaceIcon moodId={mood.id} size={34} />
                        <span className={`mt-1.5 text-[11px] sm:text-xs font-semibold ${isSelected ? 'text-slate-900' : 'text-slate-600'}`}>
                          {mood.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 業務時間 */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-bold text-slate-900 mb-3.5">業務時間</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">開始</label>
                    <div className="relative">
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">終了</label>
                    <div className="relative">
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">休憩（分）</label>
                    <input
                      type="number"
                      min="0"
                      max="300"
                      step="15"
                      value={breakMinutes}
                      onChange={(e) => setBreakMinutes(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                    />
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  実働 <span className="text-base font-bold text-slate-900 mx-0.5 tabular-nums">{actualWorkHoursText}</span> 時間
                </p>
              </section>

              {/* 目標の評価・良かったこと・課題点・その他 */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-5">
                {/* 今日の目標はどうでしたか */}
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <label className="text-sm font-bold text-slate-900">今日の目標はどうでしたか</label>
                    <span className="text-[11px] text-slate-400">任意</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['達成できた', 'おおむね達成', 'もう少し'].map((choice) => {
                      const active = goalEval === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => setGoalEval(active ? '' : choice)}
                          className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-50 border-blue-600 text-blue-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 良かったこと */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <label className="text-sm font-bold text-slate-900">良かったこと</label>
                    <span className="text-[11px] text-slate-400">小さなことでも</span>
                  </div>
                  <textarea
                    rows={3}
                    value={goodPoint}
                    onChange={(e) => setGoodPoint(e.target.value)}
                    placeholder="例：朝の打ち合わせで認識を合わせられた"
                    className="w-full border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                  />
                </div>

                {/* 課題点 */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <label className="text-sm font-bold text-slate-900">課題点</label>
                    <span className="text-[11px] text-slate-400">困っていること、気になること</span>
                  </div>
                  <textarea
                    rows={3}
                    value={issuePoint}
                    onChange={(e) => setIssuePoint(e.target.value)}
                    placeholder="例：仕様の確認に時間がかかっている"
                    className="w-full border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                  />
                </div>

                {/* その他 */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <label className="text-sm font-bold text-slate-900">その他</label>
                    <span className="text-[11px] text-slate-400">任意</span>
                  </div>
                  <textarea
                    rows={3}
                    value={otherNote}
                    onChange={(e) => setOtherNote(e.target.value)}
                    placeholder="相談したいこと、共有したいことなど"
                    className="w-full border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                  />
                </div>
              </section>

              {/* 送信ボタン */}
              <div className="pt-1 pb-6">
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-bold text-sm py-3.5 rounded-full shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  日報を送信する
                </button>
              </div>
            </form>
          )}

          {/* =========================================================
              3. ふりかえり画面
          ========================================================= */}
          {activeTab === 'reflection' && (
            <div className="space-y-5">
              {/* ヘッダーと年月セレクタ */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-slate-900 leading-tight">ふりかえり</h1>
                  <p className="text-sm text-slate-500 mt-1">気持ちの波は、あって自然です。</p>
                </div>

                <div className="relative self-start sm:self-auto">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="appearance-none bg-white border border-slate-200 rounded-xl pl-4 pr-9 py-2 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    {monthOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* カレンダーカード */}
              <section className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200/80">
                {/* 曜日ヘッダー */}
                <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400 mb-2">
                  {['日', '月', '火', '水', '木', '金', '土'].map((w) => (
                    <div key={w} className="py-1">
                      {w}
                    </div>
                  ))}
                </div>

                {/* 日付グリッド */}
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {calendarCells.map((day, idx) => {
                    if (!day) {
                      return <div key={idx} className="h-14 sm:h-16 rounded-xl" />;
                    }
                    const rec = allMonthRecords[day];
                    const isSelected = selectedDay === day;

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => rec && setSelectedDay(isSelected ? null : day)}
                        className={`h-14 sm:h-16 rounded-xl flex flex-col items-center justify-between py-1.5 px-1 transition-all ${
                          rec
                            ? 'bg-slate-50 hover:bg-blue-50/60 cursor-pointer'
                            : 'bg-slate-50/40 cursor-default'
                        } ${isSelected ? 'ring-2 ring-blue-600 bg-blue-50' : ''}`}
                      >
                        <span
                          className={`text-[11px] font-medium ${
                            isCurrentMonth && day === today.day ? 'text-blue-700 font-bold' : 'text-slate-600'
                          }`}
                        >
                          {day}
                        </span>

                        {rec ? (
                          <div className="flex flex-col items-center">
                            <MoodFaceIcon moodId={rec.mood} size={24} />
                            {/* 日報ありのインディゴドット */}
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                rec.hasReport ? 'bg-indigo-500' : 'bg-transparent'
                              }`}
                            />
                          </div>
                        ) : (
                          <div className="h-6" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 凡例 */}
                <div className="flex items-center gap-4 mt-4 pt-2 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    日報あり
                  </span>
                  <span>日付を押すと内容を表示します</span>
                </div>

                {/* 選択された日付のプレビュー表示 */}
                {selectedDay && allMonthRecords[selectedDay] && (
                  <div className="mt-4 p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-800">
                        {allMonthRecords[selectedDay].dateStr} の詳細
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDay(null)}
                        className="text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        閉じる
                      </button>
                    </div>
                    {allMonthRecords[selectedDay].hasReport ? (
                      <div className="space-y-1 text-slate-700 pt-1">
                        <p>業務時間：{allMonthRecords[selectedDay].workTime || '8:00'}</p>
                        <p>目標の評価：{allMonthRecords[selectedDay].goalEval}</p>
                        <p>良かったこと：{allMonthRecords[selectedDay].goodPoint}</p>
                        <p>課題点：{allMonthRecords[selectedDay].issuePoint}</p>
                      </div>
                    ) : (
                      <p className="text-slate-600">この日は気分の記録のみ行いました。</p>
                    )}
                  </div>
                )}
              </section>

              {/* 記録日数サマリーカード */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80">
                  <p className="text-xs font-medium text-slate-500 mb-1.5">気持ちを記録した日</p>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {recordedDaysCount}
                    <span className="text-xs font-medium text-slate-500 ml-1">日</span>
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80">
                  <p className="text-xs font-medium text-slate-500 mb-1.5">日報を送った日</p>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {reportedDaysCount}
                    <span className="text-xs font-medium text-slate-500 ml-1">日</span>
                  </p>
                </div>
              </div>

              {/* 最近の記録リスト */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-bold text-slate-900 mb-4">最近の記録</h2>

                <div className="divide-y divide-slate-100">
                  {recentRecordList.slice(0, 5).map((item) => {
                    const moodInfo = MOODS.find((m) => m.id === item.mood) || MOODS[2];
                    return (
                      <div key={item.day} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3.5">
                        <div className="mt-0.5 shrink-0">
                          <MoodFaceIcon moodId={item.mood} size={32} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-xs sm:text-sm font-bold text-slate-900">
                              {item.dateStr}
                            </span>
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {moodInfo.label}
                            </span>
                            {item.hasReport ? (
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                                日報あり
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                                気分のみ
                              </span>
                            )}
                          </div>

                          {item.hasReport && (
                            <dl className="grid grid-cols-[76px_1fr] gap-y-1 text-xs mt-2">
                              <dt className="text-slate-400">業務時間</dt>
                              <dd className="text-slate-700 font-medium">{item.workTime || '8:00'}</dd>

                              {item.goalEval && (
                                <>
                                  <dt className="text-slate-400">目標の評価</dt>
                                  <dd className="text-slate-700">{item.goalEval}</dd>
                                </>
                              )}

                              {item.goodPoint && (
                                <>
                                  <dt className="text-slate-400">良かったこと</dt>
                                  <dd className="text-slate-700">{item.goodPoint}</dd>
                                </>
                              )}

                              {item.issuePoint && (
                                <>
                                  <dt className="text-slate-400">課題点</dt>
                                  <dd className="text-slate-700">{item.issuePoint}</dd>
                                </>
                              )}
                            </dl>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* =========================================================
              4. 通知設定画面
          ========================================================= */}
          {activeTab === 'notifications' && (
            <div className="relative space-y-5">
              {/* 右上フローティング通知プレビュー（キャプチャ再現） */}
              {showNotifPreview && (
                <div className="sm:absolute sm:-top-3 sm:-right-2 z-20 w-full sm:w-[330px] bg-white rounded-2xl p-4 shadow-xl shadow-slate-900/10 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                        <Heart className="w-2.5 h-2.5 fill-current" />
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        こころ日和 · いま
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotifPreview(false)}
                      className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                      aria-label="通知プレビューを閉じる"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs font-bold text-slate-900 mb-3">
                    ひと息つきませんか？ いまの気持ちをぽちっと。
                  </p>

                  <div className="grid grid-cols-5 gap-1.5">
                    {MOODS.map((mood) => (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => {
                          handleSelectMood(mood.id);
                          setShowNotifPreview(false);
                          showToast(`「${mood.label}」を選択しました（ホームで「メモを残す」を押すと保存されます）`);
                        }}
                        style={{ backgroundColor: mood.bgLight }}
                        className="flex flex-col items-center justify-center py-2 px-0.5 rounded-xl hover:scale-105 transition-transform cursor-pointer"
                      >
                        <MoodFaceIcon moodId={mood.id} size={24} />
                        <span className="mt-1 text-[9px] font-bold text-slate-700 tracking-tighter">
                          {mood.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ヘッダー */}
              <div>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-slate-900 leading-tight">通知の設定</h1>
                <p className="text-sm text-slate-500 mt-1">
                  気持ちを記録するきっかけを、あなたのタイミングで。
                </p>
              </div>

              {/* 1. お知らせを受け取る */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">お知らせを受け取る</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    オフにしても記録はいつでもできます
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiveNotifications(!receiveNotifications)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                    receiveNotifications ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      receiveNotifications ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </section>

              {/* 2. 通知する時間 */}
              <section
                className={`bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 transition-opacity ${
                  receiveNotifications ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-slate-900">通知する時間</h2>
                  <button
                    type="button"
                    onClick={handleAddNotifTime}
                    className="px-3.5 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    ＋ 時間を追加
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {notifTimes.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <input
                        type="time"
                        value={item.time}
                        onChange={(e) => handleChangeNotifTime(item.id, e.target.value)}
                        className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
                      />

                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleNotifTime(item.id)}
                          className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                            item.enabled ? 'bg-blue-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                              item.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNotifTime(item.id)}
                          className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                          aria-label="時間を削除"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. 通知する曜日 */}
              <section
                className={`bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 transition-opacity ${
                  receiveNotifications ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <h2 className="text-sm font-bold text-slate-900 mb-3.5">通知する曜日</h2>
                <div className="flex flex-wrap gap-2">
                  {['月', '火', '水', '木', '金', '土', '日'].map((day) => {
                    const isSelected = notifDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleToggleNotifDay(day)}
                        className={`w-9 h-9 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. 通知の見え方 */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
                <h2 className="text-sm font-bold text-slate-900">通知の見え方</h2>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  通知からそのまま、ワンタップで記録できるイメージです。
                </p>
                <button
                  type="button"
                  onClick={() => setShowNotifPreview(true)}
                  className="px-5 py-2.5 rounded-full border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  通知を試してみる
                </button>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// 「今日」の日付をリクエスト時に決めるため、Suspense で囲んで静的プリレンダーから外す
export default function MemberApp({ user, initialTab }: { user: MemberUser; initialTab: string }) {
  return (
    <Suspense fallback={null}>
      <App user={user} initialTab={initialTab} />
    </Suspense>
  );
}

'use client';

import React, { useState, useMemo } from 'react';
import {
  Home,
  PenLine,
  Calendar as CalendarIcon,
  Bell,
  Heart,
  Check,
  Clock,
  ChevronDown,
  Menu,
  X,
  Send,
  Sparkles,
} from 'lucide-react';

// 気持ち（ムード）の定義データ
const MOODS = [
  {
    id: 'very_good',
    label: 'とても良い',
    color: '#1b8a6b',
    bgLight: '#eef7f4',
    borderLight: '#a7d7c8',
  },
  {
    id: 'good',
    label: '良い',
    color: '#349878',
    bgLight: '#f1f8f5',
    borderLight: '#b8e0d2',
  },
  {
    id: 'normal',
    label: 'ふつう',
    color: '#7a8280',
    bgLight: '#f4f5f4',
    borderLight: '#d1d5d3',
  },
  {
    id: 'tired',
    label: '少し疲れた',
    color: '#d98a2b',
    bgLight: '#fdf7ef',
    borderLight: '#f2d3ab',
  },
  {
    id: 'hard',
    label: 'つらい',
    color: '#d64545',
    bgLight: '#fdf2f2',
    borderLight: '#f2b8b8',
  },
];

// カスタム表情アイコンコンポーネント（キャプチャの優しいタッチを再現）
const MoodFaceIcon = ({ moodId, size = 36, active = true }) => {
  const mood = MOODS.find((m) => m.id === moodId) || MOODS[2];
  const strokeColor = active ? mood.color : '#9ca3af';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="transition-transform duration-200"
    >
      {/* 外枠の円 */}
      <circle
        cx="20"
        cy="20"
        r="16.5"
        stroke={strokeColor}
        strokeWidth="2.2"
        fill={active ? '#ffffff' : 'transparent'}
      />

      {/* 表情ごとの目と口 */}
      {moodId === 'very_good' && (
        <>
          {/* 笑った目 */}
          <path
            d="M12.5 16.5C13.2 14.8 15.3 14.8 16 16.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M24 16.5C24.7 14.8 26.8 14.8 27.5 16.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* 大きな笑顔 */}
          <path
            d="M13 22.5C14.5 26.8 25.5 26.8 27 22.5H13Z"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}

      {moodId === 'good' && (
        <>
          {/* 丸い目 */}
          <circle cx="14.5" cy="16.5" r="1.7" fill={strokeColor} />
          <circle cx="25.5" cy="16.5" r="1.7" fill={strokeColor} />
          {/* 優しい微笑み */}
          <path
            d="M14 23C16 26 24 26 26 23"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {moodId === 'normal' && (
        <>
          <circle cx="14.5" cy="16.5" r="1.7" fill={strokeColor} />
          <circle cx="25.5" cy="16.5" r="1.7" fill={strokeColor} />
          {/* まっすぐな口 */}
          <line
            x1="15"
            y1="24"
            x2="25"
            y2="24"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {moodId === 'tired' && (
        <>
          {/* 少し下がった眉 */}
          <path
            d="M12.5 14L16 15"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M27.5 14L24 15"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="14.5" cy="17.5" r="1.6" fill={strokeColor} />
          <circle cx="25.5" cy="17.5" r="1.6" fill={strokeColor} />
          {/* 控えめな口 */}
          <line
            x1="15.5"
            y1="24.5"
            x2="24.5"
            y2="24.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {moodId === 'hard' && (
        <>
          {/* 困り眉 */}
          <path
            d="M12 15L16.5 13.5"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M28 15L23.5 13.5"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="14.5" cy="17.5" r="1.6" fill={strokeColor} />
          <circle cx="25.5" cy="17.5" r="1.6" fill={strokeColor} />
          {/* への字の口 */}
          <path
            d="M14.5 25.5C16.5 23 23.5 23 25.5 25.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
};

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

export default function App() {
  // ナビゲーションタブ状態 ('home' | 'report' | 'reflection' | 'notifications')
  const [activeTab, setActiveTab] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // トースト通知（alertの代わり）
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // 本日（12月18日 金曜）の状態
  const [todayMood, setTodayMood] = useState('good');
  const [recordedTime, setRecordedTime] = useState('09:15');
  const [quickMemo, setQuickMemo] = useState('');
  const [savedQuickMemo, setSavedQuickMemo] = useState('');

  // リーダーからの質問と回答状態
  const [leaderAnswer, setLeaderAnswer] = useState(null);
  const unreadQuestionCount = leaderAnswer ? 0 : 1;

  // 日報フォームの状態
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [breakMinutes, setBreakMinutes] = useState(60);
  const [goalEval, setGoalEval] = useState('');
  const [goodPoint, setGoodPoint] = useState('');
  const [issuePoint, setIssuePoint] = useState('');
  const [otherNote, setOtherNote] = useState('');
  const [todayReportSubmitted, setTodayReportSubmitted] = useState(false);

  // 過去の記録データ（今日の記録も動的にマージしてふりかえりに反映）
  const [records, setRecords] = useState(INITIAL_RECORDS);

  // カレンダーで選択された日付の詳細モーダル表示用
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('2026年12月');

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

  const handleToggleNotifTime = (id) => {
    setNotifTimes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleChangeNotifTime = (id, newTime) => {
    setNotifTimes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, time: newTime } : item))
    );
  };

  const handleDeleteNotifTime = (id) => {
    setNotifTimes((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleNotifDay = (day) => {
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

  // 気持ちボタン押下時の処理
  const handleSelectMood = (moodId) => {
    setTodayMood(moodId);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    // デモ見栄えのため初期は09:15、クリック時は現在時刻または更新感を表示
    setRecordedTime(`${hh}:${mm}`);
    const label = MOODS.find((m) => m.id === moodId)?.label;
    showToast(`「${label}」を記録しました`);
  };

  // ひとことメモ保存処理
  const handleSaveMemo = (e) => {
    e.preventDefault();
    if (!quickMemo.trim()) {
      showToast('メモを入力してください');
      return;
    }
    setSavedQuickMemo(quickMemo.trim());
    setQuickMemo('');
    showToast('ひとことメモをリーダーに共有しました');
  };

  // リーダーからの質問に回答
  const handleAnswerQuestion = (choice) => {
    setLeaderAnswer(choice);
    showToast(`「${choice}」と回答しました。リーダー画面に届きます`);
  };

  // 日報送信処理
  const handleSubmitReport = (e) => {
    e.preventDefault();
    setTodayReportSubmitted(true);
    setRecords((prev) => ({
      ...prev,
      18: {
        dateStr: '12/18 (金)',
        mood: todayMood,
        hasReport: true,
        workTime: actualWorkHoursText,
        goalEval: goalEval || '未選択',
        goodPoint: goodPoint || '（記入なし）',
        issuePoint: issuePoint || '（記入なし）',
        otherNote,
      },
    }));
    showToast('今日の日報をリーダーに送信しました！');
    setActiveTab('reflection');
  };

  // ふりかえり用の集計（18日も含めた全記録）
  const allMonthRecords = useMemo(() => {
    return {
      ...records,
      18: records[18] || {
        dateStr: '12/18 (金)',
        mood: todayMood,
        hasReport: todayReportSubmitted,
      },
    };
  }, [records, todayMood, todayReportSubmitted]);

  const recordedDaysCount = Object.keys(allMonthRecords).length;
  const reportedDaysCount = Object.values(allMonthRecords).filter((r) => r.hasReport).length;

  // カレンダー生成（2026年12月：1日は火曜日）
  const calendarCells = useMemo(() => {
    const cells = [];
    // 日・月の2日分は空白
    cells.push(null, null);
    for (let day = 1; day <= 31; day++) {
      cells.push(day);
    }
    // 5週×7日 = 35マスになるよう末尾を埋める
    while (cells.length < 35) {
      cells.push(null);
    }
    return cells;
  }, []);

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

  const currentMoodObj = MOODS.find((m) => m.id === todayMood) || MOODS[1];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f3ee] text-[#2c3330] font-sans antialiased selection:bg-[#d5ebe3]">
      {/* トースト通知 */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#265c4b] text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-fade-in">
          <Sparkles className="w-4 h-4 text-[#a7e3cf]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* モバイル用ヘッダー */}
      <header className="md:hidden flex items-center justify-between bg-white border-b border-[#e8e7e1] px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#e3f1ec] flex items-center justify-center text-[#2f7d64]">
            <Heart className="w-4 h-4 fill-current" />
          </div>
          <span className="font-bold text-base tracking-tight text-[#2c3330]">こころ日和</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-[#5a6360] hover:bg-[#f4f3ee]"
          aria-label="メニューを開く"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* モバイル用ドロワーメニュー */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-20 bg-black/20 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-64 h-full bg-white p-4 flex flex-col justify-between shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center gap-2.5 px-2 py-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-[#e3f1ec] flex items-center justify-center text-[#2f7d64]">
                  <Heart className="w-4 h-4 fill-current" />
                </div>
                <span className="font-bold text-base text-[#2c3330]">こころ日和</span>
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
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#e5f2ed] text-[#286b56] font-semibold'
                          : 'text-[#5c6662] hover:bg-[#f7f7f4]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge > 0 && (
                        <span className="w-5 h-5 rounded-full bg-[#68639c] text-white text-xs flex items-center justify-center font-semibold">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#ecebe6] pt-4 flex items-center gap-3 px-2">
              <div className="w-9 h-9 rounded-full bg-[#e3f1ec] text-[#2f7d64] font-semibold text-sm flex items-center justify-center">
                佐
              </div>
              <div>
                <div className="text-sm font-semibold text-[#2c3330]">佐藤 さくら</div>
                <div className="text-xs text-[#8a938f]">メンバー</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* デスクトップ用左サイドバー */}
      <aside className="hidden md:flex md:w-60 lg:w-64 bg-white border-r border-[#eae9e4] flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div className="p-5">
          {/* ブランドロゴ */}
          <div className="flex items-center gap-2.5 px-2 mb-7">
            <div className="w-8 h-8 rounded-full bg-[#e1f0eb] flex items-center justify-center text-[#2f7d64]">
              <Heart className="w-4 h-4 fill-current" />
            </div>
            <span className="font-bold text-[15px] tracking-wide text-[#2c3330]">こころ日和</span>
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
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                    isActive
                      ? 'bg-[#e6f3ee] text-[#266b56] font-semibold'
                      : 'text-[#5b6561] hover:bg-[#f7f7f4] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#266b56]' : 'text-[#7b8581]'}`} />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="w-5 h-5 rounded-full bg-[#6b66a1] text-white text-[11px] flex items-center justify-center font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* ユーザープロフィール（下部固定） */}
        <div className="p-4 border-t border-[#efeee9]">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-9 h-9 rounded-full bg-[#e2f1ec] text-[#2c7860] font-semibold text-sm flex items-center justify-center shrink-0">
              佐
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#2c3330] truncate">佐藤 さくら</p>
              <p className="text-xs text-[#8a938f]">メンバー</p>
            </div>
          </div>
        </div>
      </aside>

      {/* メインコンテンツエリア */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-9">
        <div className="max-w-3xl mx-auto">
          {/* =========================================================
              1. ホーム画面
          ========================================================= */}
          {activeTab === 'home' && (
            <div className="space-y-5">
              {/* ヘッダー挨拶 */}
              <div className="mb-2">
                <p className="text-xs font-medium text-[#7e8783] mb-1">12月18日（金）</p>
                <h1 className="text-xl sm:text-2xl font-bold text-[#262d2a] tracking-tight">
                  おつかれさまです、さくらさん
                </h1>
              </div>

              {/* いまの気持ち選択カード */}
              <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                <div className="text-center mb-5">
                  <h2 className="text-base font-bold text-[#262d2a]">
                    いまの気持ちは、どれに近いですか？
                  </h2>
                  <p className="text-xs text-[#858e8a] mt-1">
                    ひとつ押すだけで記録できます。日報は書かなくても大丈夫。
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
                        onClick={() => handleSelectMood(mood.id)}
                        style={{
                          backgroundColor: isSelected ? mood.bgLight : '#f8f8f6',
                          borderColor: isSelected ? mood.color : 'transparent',
                        }}
                        className={`flex flex-col items-center justify-center py-3.5 sm:py-4 px-1 rounded-2xl border-2 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] ${
                          isSelected ? 'shadow-xs' : 'hover:bg-[#f2f2ee]'
                        }`}
                      >
                        <MoodFaceIcon moodId={mood.id} size={38} active={true} />
                        <span
                          className={`mt-2 text-[11px] sm:text-xs font-semibold tracking-tight ${
                            isSelected ? 'text-[#262d2a]' : 'text-[#5b6561]'
                          }`}
                        >
                          {mood.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 記録完了フィードバック＋ひとことメモ入力枠 */}
                <div className="bg-[#e8f3ef] rounded-xl p-4 sm:p-5 transition-all">
                  <div className="mb-3">
                    <p className="text-xs sm:text-sm font-bold text-[#225948]">
                      「{currentMoodObj.label}」を記録しました（{recordedTime}）
                    </p>
                    <p className="text-xs text-[#4a7869] mt-0.5">
                      記録ありがとうございます。今日も自分のペースで。
                    </p>
                  </div>

                  <form onSubmit={handleSaveMemo} className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={quickMemo}
                      onChange={(e) => setQuickMemo(e.target.value)}
                      placeholder="ひとことメモ（任意）"
                      className="flex-1 bg-white border border-[#d2e4dd] rounded-xl px-3.5 py-2.5 text-sm text-[#2c3330] placeholder-[#9aa39f] focus:outline-none focus:ring-2 focus:ring-[#327a63]/30"
                    />
                    <button
                      type="submit"
                      className="bg-[#327a63] hover:bg-[#286451] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-colors shrink-0 cursor-pointer"
                    >
                      メモを残す
                    </button>
                  </form>

                  {savedQuickMemo && (
                    <div className="mt-2.5 text-xs text-[#265c4b] bg-white/70 rounded-lg px-3 py-2 flex items-center justify-between">
                      <span>送信済みメモ：「{savedQuickMemo}」</span>
                      <span className="text-[11px] text-[#558576]">リーダーに共有中</span>
                    </div>
                  )}
                </div>

                <p className="text-center text-[11px] text-[#929b97] mt-4">
                  記録はあなたとリーダーだけが見られます。気持ちは何度でも変えられます。
                </p>
              </section>

              {/* リーダーからの質問カード */}
              <section className="bg-[#eeedf7] rounded-2xl p-5 sm:p-6 border border-[#e0dff0]">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="inline-block bg-white text-[#5d5894] text-[11px] font-bold px-3 py-1 rounded-full shadow-2xs">
                    リーダーからの質問
                  </span>
                  {leaderAnswer && (
                    <span className="text-xs font-medium text-[#5d5894] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> 回答済み（リーダー画面に反映）
                    </span>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-bold text-[#2b2a3d] mb-3.5">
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
                            ? 'bg-[#635e9c] text-white shadow-xs'
                            : 'bg-white text-[#3d3b54] hover:bg-[#f8f8fc] border border-[#dcdbef]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[#7a7894]">答えられるときで大丈夫です。</p>
              </section>

              {/* 最近の気持ち（直近7日分） */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-[#262d2a]">最近の気持ち</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reflection')}
                    className="text-xs font-semibold text-[#2d7a62] hover:underline cursor-pointer"
                  >
                    ふりかえる
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
                  {[
                    { label: '12/10', mood: 'good' },
                    { label: '12/11', mood: 'good' },
                    { label: '12/14', mood: 'good' },
                    { label: '12/15', mood: 'normal' },
                    { label: '12/16', mood: 'normal' },
                    { label: '12/17', mood: 'normal' },
                    { label: '今日', mood: todayMood, isToday: true },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col items-center py-2.5 px-1 rounded-xl ${
                        item.isToday ? 'bg-[#e9f4f0] ring-1 ring-[#b7ddd0]' : ''
                      }`}
                    >
                      <MoodFaceIcon moodId={item.mood} size={30} />
                      <span
                        className={`mt-1.5 text-[11px] ${
                          item.isToday ? 'font-bold text-[#266b56]' : 'text-[#88918d]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 日報を書く誘導バナー */}
              <section className="bg-white rounded-2xl p-5 sm:px-6 sm:py-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#262d2a]">日報を書く</h3>
                    <span className="text-[11px] font-medium bg-[#f1f1ed] text-[#78807d] px-2 py-0.5 rounded-md">
                      任意
                    </span>
                    {todayReportSubmitted && (
                      <span className="text-[11px] font-semibold bg-[#e4f2ed] text-[#286b56] px-2 py-0.5 rounded-md">
                        本日送信済み
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#858e8a] mt-1">
                    書きたいことがある日だけでも大丈夫です。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="px-5 py-2.5 rounded-xl border border-[#c9dcd5] text-[#2a6f59] hover:bg-[#f0f7f4] text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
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
                <p className="text-xs font-medium text-[#7e8783] mb-1">12月18日（金）</p>
                <h1 className="text-xl sm:text-2xl font-bold text-[#262d2a]">今日の日報</h1>
                <p className="text-xs text-[#858e8a] mt-1">書ける項目だけで大丈夫です。</p>
              </div>

              {/* いまの気持ち */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                <h2 className="text-sm font-bold text-[#262d2a] mb-3.5">いまの気持ち</h2>
                <div className="grid grid-cols-5 gap-2 sm:gap-3">
                  {MOODS.map((mood) => {
                    const isSelected = todayMood === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => setTodayMood(mood.id)}
                        style={{
                          backgroundColor: isSelected ? mood.bgLight : '#f8f8f6',
                          borderColor: isSelected ? mood.color : 'transparent',
                        }}
                        className="flex flex-col items-center justify-center py-3 px-1 rounded-2xl border-2 transition-all cursor-pointer"
                      >
                        <MoodFaceIcon moodId={mood.id} size={34} />
                        <span className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#3c4441]">
                          {mood.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 業務時間 */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                <h2 className="text-sm font-bold text-[#262d2a] mb-3.5">業務時間</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs text-[#7e8783] mb-1.5">開始</label>
                    <div className="relative">
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full border border-[#e0dfd9] rounded-xl px-3.5 py-2.5 text-sm text-[#2c3330] focus:outline-none focus:border-[#327a63]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#7e8783] mb-1.5">終了</label>
                    <div className="relative">
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full border border-[#e0dfd9] rounded-xl px-3.5 py-2.5 text-sm text-[#2c3330] focus:outline-none focus:border-[#327a63]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#7e8783] mb-1.5">休憩（分）</label>
                    <input
                      type="number"
                      min="0"
                      max="300"
                      step="15"
                      value={breakMinutes}
                      onChange={(e) => setBreakMinutes(e.target.value)}
                      className="w-full border border-[#e0dfd9] rounded-xl px-3.5 py-2.5 text-sm text-[#2c3330] focus:outline-none focus:border-[#327a63]"
                    />
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#69736f]">
                  実働 <span className="text-base font-bold text-[#262d2a] mx-0.5">{actualWorkHoursText}</span> 時間
                </p>
              </section>

              {/* 目標の評価・良かったこと・課題点・その他 */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6] space-y-5">
                {/* 今日の目標はどうでしたか */}
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <label className="text-sm font-bold text-[#262d2a]">今日の目標はどうでしたか</label>
                    <span className="text-[11px] text-[#8c9591]">任意</span>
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
                              ? 'bg-[#e6f3ee] border-[#327a63] text-[#266b56]'
                              : 'bg-white border-[#e0dfd9] text-[#5c6662] hover:bg-[#f8f8f6]'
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
                    <label className="text-sm font-bold text-[#262d2a]">良かったこと</label>
                    <span className="text-[11px] text-[#8c9591]">小さなことでも</span>
                  </div>
                  <textarea
                    rows={3}
                    value={goodPoint}
                    onChange={(e) => setGoodPoint(e.target.value)}
                    placeholder="例：朝の打ち合わせで認識を合わせられた"
                    className="w-full border border-[#e0dfd9] rounded-xl p-3.5 text-sm text-[#2c3330] placeholder-[#a3aca8] focus:outline-none focus:border-[#327a63]"
                  />
                </div>

                {/* 課題点 */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <label className="text-sm font-bold text-[#262d2a]">課題点</label>
                    <span className="text-[11px] text-[#8c9591]">困っていること、気になること</span>
                  </div>
                  <textarea
                    rows={3}
                    value={issuePoint}
                    onChange={(e) => setIssuePoint(e.target.value)}
                    placeholder="例：仕様の確認に時間がかかっている"
                    className="w-full border border-[#e0dfd9] rounded-xl p-3.5 text-sm text-[#2c3330] placeholder-[#a3aca8] focus:outline-none focus:border-[#327a63]"
                  />
                </div>

                {/* その他 */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <label className="text-sm font-bold text-[#262d2a]">その他</label>
                    <span className="text-[11px] text-[#8c9591]">任意</span>
                  </div>
                  <textarea
                    rows={3}
                    value={otherNote}
                    onChange={(e) => setOtherNote(e.target.value)}
                    placeholder="相談したいこと、共有したいことなど"
                    className="w-full border border-[#e0dfd9] rounded-xl p-3.5 text-sm text-[#2c3330] placeholder-[#a3aca8] focus:outline-none focus:border-[#327a63]"
                  />
                </div>
              </section>

              {/* 送信ボタン */}
              <div className="pt-1 pb-6">
                <button
                  type="submit"
                  className="w-full bg-[#357c65] hover:bg-[#296552] text-white font-bold text-sm py-3.5 rounded-full shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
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
                  <h1 className="text-xl sm:text-2xl font-bold text-[#262d2a]">ふりかえり</h1>
                  <p className="text-xs text-[#858e8a] mt-1">気持ちの波は、あって自然です。</p>
                </div>

                <div className="relative self-start sm:self-auto">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="appearance-none bg-white border border-[#e0dfd9] rounded-xl pl-4 pr-9 py-2 text-xs sm:text-sm font-semibold text-[#2c3330] focus:outline-none cursor-pointer"
                  >
                    <option value="2026年12月">2026年12月</option>
                    <option value="2026年11月">2026年11月</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#7b8581] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* カレンダーカード */}
              <section className="bg-white rounded-2xl p-4 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                {/* 曜日ヘッダー */}
                <div className="grid grid-cols-7 text-center text-[11px] font-medium text-[#8a938f] mb-2">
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
                            ? 'bg-[#f8f8f5] hover:bg-[#eff5f2] cursor-pointer'
                            : 'bg-[#fbfbf9] cursor-default'
                        } ${isSelected ? 'ring-2 ring-[#327a63] bg-[#edf6f3]' : ''}`}
                      >
                        <span
                          className={`text-[11px] font-medium ${
                            day === 18 ? 'text-[#286b56] font-bold' : 'text-[#6e7773]'
                          }`}
                        >
                          {day}
                        </span>

                        {rec ? (
                          <div className="flex flex-col items-center">
                            <MoodFaceIcon moodId={rec.mood} size={24} />
                            {/* 日報ありの紫ドット */}
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                rec.hasReport ? 'bg-[#6b66a1]' : 'bg-transparent'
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
                <div className="flex items-center gap-4 mt-4 pt-2 text-[11px] text-[#7e8783]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#6b66a1]" />
                    日報あり
                  </span>
                  <span>日付を押すと内容を表示します</span>
                </div>

                {/* 選択された日付のプレビュー表示 */}
                {selectedDay && allMonthRecords[selectedDay] && (
                  <div className="mt-4 p-4 rounded-xl bg-[#f4f8f6] border border-[#d7e8e1] text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#265c4b]">
                        {allMonthRecords[selectedDay].dateStr} の詳細
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDay(null)}
                        className="text-[#7e8783] hover:text-[#2c3330]"
                      >
                        閉じる
                      </button>
                    </div>
                    {allMonthRecords[selectedDay].hasReport ? (
                      <div className="space-y-1 text-[#3d4743] pt-1">
                        <p>業務時間：{allMonthRecords[selectedDay].workTime || '8:00'}</p>
                        <p>目標の評価：{allMonthRecords[selectedDay].goalEval}</p>
                        <p>良かったこと：{allMonthRecords[selectedDay].goodPoint}</p>
                        <p>課題点：{allMonthRecords[selectedDay].issuePoint}</p>
                      </div>
                    ) : (
                      <p className="text-[#6c7571]">この日は気分の記録のみ行いました。</p>
                    )}
                  </div>
                )}
              </section>

              {/* 記録日数サマリーカード */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                  <p className="text-xs text-[#7e8783] mb-1.5">気持ちを記録した日</p>
                  <p className="text-2xl font-bold text-[#262d2a]">
                    {recordedDaysCount}
                    <span className="text-xs font-normal text-[#6e7773] ml-1">日</span>
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                  <p className="text-xs text-[#7e8783] mb-1.5">日報を送った日</p>
                  <p className="text-2xl font-bold text-[#262d2a]">
                    {reportedDaysCount}
                    <span className="text-xs font-normal text-[#6e7773] ml-1">日</span>
                  </p>
                </div>
              </div>

              {/* 最近の記録リスト */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                <h2 className="text-sm font-bold text-[#262d2a] mb-4">最近の記録</h2>

                <div className="divide-y divide-[#efeee9]">
                  {recentRecordList.slice(0, 5).map((item) => {
                    const moodInfo = MOODS.find((m) => m.id === item.mood) || MOODS[2];
                    return (
                      <div key={item.day} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3.5">
                        <div className="mt-0.5 shrink-0">
                          <MoodFaceIcon moodId={item.mood} size={32} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-xs sm:text-sm font-bold text-[#262d2a]">
                              {item.dateStr}
                            </span>
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#f1f2f0] text-[#5c6662]">
                              {moodInfo.label}
                            </span>
                            {item.hasReport ? (
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e3f1ec] text-[#286b56]">
                                日報あり
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#f5f6f4] text-[#7c8581]">
                                気分のみ
                              </span>
                            )}
                          </div>

                          {item.hasReport && (
                            <dl className="grid grid-cols-[76px_1fr] gap-y-1 text-xs mt-2">
                              <dt className="text-[#8a938f]">業務時間</dt>
                              <dd className="text-[#37403d] font-medium">{item.workTime || '8:00'}</dd>

                              {item.goalEval && (
                                <>
                                  <dt className="text-[#8a938f]">目標の評価</dt>
                                  <dd className="text-[#37403d]">{item.goalEval}</dd>
                                </>
                              )}

                              {item.goodPoint && (
                                <>
                                  <dt className="text-[#8a938f]">良かったこと</dt>
                                  <dd className="text-[#37403d]">{item.goodPoint}</dd>
                                </>
                              )}

                              {item.issuePoint && (
                                <>
                                  <dt className="text-[#8a938f]">課題点</dt>
                                  <dd className="text-[#37403d]">{item.issuePoint}</dd>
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
                <div className="sm:absolute sm:-top-3 sm:-right-2 z-20 w-full sm:w-[330px] bg-white rounded-2xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.09)] border border-[#e8e7e1]">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-[#e1f0eb] flex items-center justify-center text-[#2f7d64]">
                        <Heart className="w-2.5 h-2.5 fill-current" />
                      </span>
                      <span className="text-[11px] font-medium text-[#7e8783]">
                        こころ日和 · いま
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotifPreview(false)}
                      className="text-[#9aa39f] hover:text-[#2c3330] p-0.5 cursor-pointer"
                      aria-label="通知プレビューを閉じる"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs font-bold text-[#262d2a] mb-3">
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
                        }}
                        style={{ backgroundColor: mood.bgLight }}
                        className="flex flex-col items-center justify-center py-2 px-0.5 rounded-xl hover:scale-105 transition-transform cursor-pointer"
                      >
                        <MoodFaceIcon moodId={mood.id} size={24} />
                        <span className="mt-1 text-[9px] font-bold text-[#37403d] tracking-tighter">
                          {mood.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ヘッダー */}
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#262d2a]">通知の設定</h1>
                <p className="text-xs text-[#858e8a] mt-1">
                  気持ちを記録するきっかけを、あなたのタイミングで。
                </p>
              </div>

              {/* 1. お知らせを受け取る */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6] flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-[#262d2a]">お知らせを受け取る</h2>
                  <p className="text-xs text-[#858e8a] mt-1">
                    オフにしても記録はいつでもできます
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiveNotifications(!receiveNotifications)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                    receiveNotifications ? 'bg-[#327a63]' : 'bg-[#d4d6d5]'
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
                className={`bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6] transition-opacity ${
                  receiveNotifications ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-[#262d2a]">通知する時間</h2>
                  <button
                    type="button"
                    onClick={handleAddNotifTime}
                    className="px-3.5 py-1.5 rounded-full border border-[#e0dfd9] hover:bg-[#f7f7f4] text-xs font-semibold text-[#2c3330] transition-colors cursor-pointer"
                  >
                    ＋ 時間を追加
                  </button>
                </div>

                <div className="divide-y divide-[#efeee9]">
                  {notifTimes.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <input
                        type="time"
                        value={item.time}
                        onChange={(e) => handleChangeNotifTime(item.id, e.target.value)}
                        className="border border-[#e0dfd9] rounded-xl px-3.5 py-2 text-sm font-bold text-[#262d2a] bg-white focus:outline-none focus:border-[#327a63]"
                      />

                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleNotifTime(item.id)}
                          className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                            item.enabled ? 'bg-[#327a63]' : 'bg-[#d4d6d5]'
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
                          className="text-[#9aa39f] hover:text-[#5c6662] p-1 cursor-pointer"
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
                className={`bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6] transition-opacity ${
                  receiveNotifications ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <h2 className="text-sm font-bold text-[#262d2a] mb-3.5">通知する曜日</h2>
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
                            ? 'bg-[#e3f1ec] text-[#286b56] border border-[#b8ddd0]'
                            : 'bg-white text-[#7e8783] border border-[#e4e3dd] hover:bg-[#f7f7f4]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. 通知の見え方 */}
              <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#ecebe6]">
                <h2 className="text-sm font-bold text-[#262d2a]">通知の見え方</h2>
                <p className="text-xs text-[#858e8a] mt-1 mb-4">
                  通知からそのまま、ワンタップで記録できるイメージです。
                </p>
                <button
                  type="button"
                  onClick={() => setShowNotifPreview(true)}
                  className="px-5 py-2.5 rounded-full border border-[#c9dcd5] text-[#2a6f59] hover:bg-[#f0f7f4] text-xs font-semibold transition-colors cursor-pointer"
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
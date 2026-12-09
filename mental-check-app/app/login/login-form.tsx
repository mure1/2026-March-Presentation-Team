'use client';

import { useState } from 'react';
import { Heart } from 'lucide-react';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'ログインに失敗しました');
        setBusy(false);
        return;
      }
      window.location.href = data.redirect;
    } catch {
      setError('通信に失敗しました。もう一度お試しください');
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f3f2ee] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#e3f1ec] flex items-center justify-center text-[#2f7d64]">
            <Heart className="w-5 h-5 fill-current" />
          </div>
          <span className="text-xl font-bold text-[#262d2a]">こころ日和</span>
        </div>

        <form
          onSubmit={submit}
          className="bg-white rounded-2xl border border-[#ecebe6] shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 space-y-4"
        >
          <div>
            <h1 className="text-base font-bold text-[#262d2a]">ログイン</h1>
            <p className="text-xs text-[#858e8a] mt-1">登録されたメールアドレスでログインしてください。</p>
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-bold text-[#262d2a] mb-1.5">
              メールアドレス
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#e0dfd9] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#327a63]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold text-[#262d2a] mb-1.5">
              パスワード
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#e0dfd9] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#327a63]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#a14a3c] bg-[#fbeeea] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[#357c65] hover:bg-[#296552] disabled:opacity-60 text-white font-bold text-sm py-3 rounded-full cursor-pointer"
          >
            {busy ? 'ログイン中…' : 'ログイン'}
          </button>
        </form>
      </div>
    </main>
  );
}

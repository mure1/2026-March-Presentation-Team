'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';

export default function LogoutButton({
  className = '',
  variant = 'default',
}: {
  className?: string;
  variant?: 'default' | 'dark';
}) {
  const [busy, setBusy] = useState(false);

  const logout = async () => {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    // 画面に残っているデータを確実に捨てるため、フルリロードでログイン画面へ
    window.location.href = '/login';
  };

  const colorCls =
    variant === 'dark'
      ? 'text-slate-300 hover:text-white transition-colors'
      : 'text-[#6e7773] hover:text-[#266b56]';

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 ${colorCls} ${className}`}
    >
      <LogOut className="w-3.5 h-3.5" />
      ログアウト
    </button>
  );
}

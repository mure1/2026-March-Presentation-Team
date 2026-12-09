'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart } from 'lucide-react';
import LogoutButton from '../logout-button';
import { adminMenuTitle, adminNavFor, MEMBER_NAV } from '../lib/nav';
import { ROLE_LABELS, type Role } from '../lib/roles';

type Props = {
  me: { name: string; role: Role };
  alsoMember: boolean; // 誰かのメンバーでもある → メンバーメニューも出す
  children: React.ReactNode;
};

export default function AdminShell({ me, alsoMember, children }: Props) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const itemCls = (active: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
      active ? 'bg-[#e6f3ee] text-[#266b56] font-semibold' : 'text-[#5b6561] hover:bg-[#f7f7f4] font-medium'
    }`;

  const adminNav = adminNavFor(me.role);
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f3ee] text-[#2c3330]">
      {/* デスクトップ：左サイドバー */}
      <aside className="hidden md:flex md:w-60 lg:w-64 bg-white border-r border-[#eae9e4] flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div className="p-5 overflow-y-auto">
          <div className="flex items-center gap-2.5 px-2 mb-7">
            <div className="w-8 h-8 rounded-full bg-[#e1f0eb] flex items-center justify-center text-[#2f7d64]">
              <Heart className="w-4 h-4 fill-current" />
            </div>
            <span className="font-bold text-[15px] tracking-wide">こころ日和</span>
          </div>

          {alsoMember && (
            <>
              <nav className="space-y-1.5" aria-label="メンバーメニュー">
                {MEMBER_NAV.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className={itemCls(false)}>
                    <Icon className="w-4 h-4 text-[#7b8581]" />
                    {label}
                  </Link>
                ))}
              </nav>
            </>
          )}

          <p className={`px-3.5 mb-2 text-[11px] font-semibold text-[#8a938f] ${alsoMember ? 'mt-7' : ''}`}>{adminMenuTitle(me.role)}</p>
          <nav className="space-y-1.5" aria-label={adminMenuTitle(me.role)}>
            {adminNav.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className={itemCls(isActive(href))}>
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-[#efeee9]">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-9 h-9 rounded-full bg-[#e8e4f4] text-[#5b4f94] font-semibold text-sm flex items-center justify-center shrink-0">
              {me.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{me.name}</p>
              <p className="text-xs text-[#8a938f]">{ROLE_LABELS[me.role]}</p>
              <LogoutButton className="mt-1" />
            </div>
          </div>
        </div>
      </aside>

      {/* スマホ：上部バー */}
      <header className="md:hidden flex items-center justify-between bg-white border-b border-[#e8e7e1] px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#e3f1ec] flex items-center justify-center text-[#2f7d64]">
            <Heart className="w-4 h-4 fill-current" />
          </div>
          <span className="font-bold">こころ日和</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold">{me.name}</span>
          <LogoutButton />
        </div>
      </header>

      <main className="flex-1 min-w-0 px-4 py-6 sm:px-8 sm:py-9 pb-24 md:pb-9">
        <div className="max-w-4xl mx-auto">{children}</div>
      </main>

      {/* スマホ：画面下メニュー（仕様書どおり）。兼任なら「メンバー画面」へも行ける */}
      <nav
        aria-label="メニュー"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#e8e7e1] flex"
      >
        {alsoMember && (
          <Link
            href="/?tab=home"
            className="flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] text-[#6e7773] border-r border-[#efeee9]"
          >
            {(() => {
              const Icon = MEMBER_NAV[0].icon;
              return <Icon className="w-5 h-5" />;
            })()}
            メンバー用
          </Link>
        )}
        {adminNav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] ${
              isActive(href) ? 'text-[#266b56] font-bold' : 'text-[#6e7773]'
            }`}
          >
            <Icon className="w-5 h-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

// 権限の確認中に出す骨組み。サイドバーの枠とロゴだけ先に出して、画面全体が消えたように見えないようにする
export function AdminShellSkeleton() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f3ee] text-[#2c3330]">
      <aside className="hidden md:flex md:w-60 lg:w-64 bg-white border-r border-[#eae9e4] flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-5">
          <div className="flex items-center gap-2.5 px-2 mb-7">
            <div className="w-8 h-8 rounded-full bg-[#e1f0eb] flex items-center justify-center text-[#2f7d64]">
              <Heart className="w-4 h-4 fill-current" />
            </div>
            <span className="font-bold text-[15px] tracking-wide">こころ日和</span>
          </div>
          <div className="space-y-2.5 animate-pulse">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-9 rounded-xl bg-[#f1f1ed]" />
            ))}
          </div>
        </div>
      </aside>
      <header className="md:hidden flex items-center bg-white border-b border-[#e8e7e1] px-4 py-3 sticky top-0 z-30">
        <span className="font-bold">こころ日和</span>
      </header>
      <main className="flex-1 min-w-0 px-4 py-6 sm:px-8 sm:py-9" />
    </div>
  );
}

import { Suspense } from 'react';
import { requireMemberPageUser } from './lib/auth';
import { isAdminRole } from './lib/roles';
import MemberApp from './member-app';

// メンバー用ホーム。セッションの確認はリクエスト時に行うため Suspense で囲む
// ?tab=home|report|reflection|notifications で開く画面を指定できる（管理者画面のメンバーメニューから使う）
export default function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return (
    <Suspense fallback={null}>
      <MemberGate searchParams={searchParams} />
    </Suspense>
  );
}

async function MemberGate({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  // メンバー、または誰かのメンバーを兼ねているリーダー等だけが入れる
  const user = await requireMemberPageUser();
  const { tab } = await searchParams;
  return (
    <MemberApp
      user={{ id: user.id, name: user.name, email: user.email, role: user.role, hasAdminMenu: isAdminRole(user.role) }}
      initialTab={typeof tab === 'string' ? tab : 'home'}
    />
  );
}

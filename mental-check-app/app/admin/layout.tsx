import { Suspense } from 'react';
import { requirePageUser } from '../lib/auth';
import { hasMemberMenu } from '../lib/roles';
import AdminShell, { AdminShellSkeleton } from './admin-shell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}

// 管理者画面全体のガード。リーダーが誰かのメンバーを兼ねる場合はメンバーメニューも出す
async function AdminLayoutGate({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(['superuser', 'leader']);
  return (
    <AdminShell
      me={{ name: user.name, role: user.role }}
      alsoMember={hasMemberMenu(user.role, user.leaderId)}
    >
      {children}
    </AdminShell>
  );
}

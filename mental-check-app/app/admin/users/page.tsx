import { Suspense } from 'react';
import { requirePageUser } from '../../lib/auth';
import { listLeaders, listManageable } from '../../lib/users';
import UsersApp from './users-app';

export default function UsersPage() {
  return (
    <Suspense fallback={null}>
      <UsersGate />
    </Suspense>
  );
}

async function UsersGate() {
  const me = await requirePageUser(['superuser', 'leader']);
  const [users, leaders] = await Promise.all([listManageable(me.role), listLeaders()]);
  return <UsersApp me={me} initialUsers={users} leaders={leaders} />;
}

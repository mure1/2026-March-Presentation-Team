import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSessionUser } from '../lib/auth';
import { homeFor } from '../lib/roles';
import LoginForm from './login-form';

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginGate />
    </Suspense>
  );
}

// ログイン済みなら、そのロールのホームへ
async function LoginGate() {
  const user = await getSessionUser();
  if (user) redirect(homeFor(user.role));
  return <LoginForm />;
}

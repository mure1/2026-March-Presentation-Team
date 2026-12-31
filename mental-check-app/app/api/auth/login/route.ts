import { authenticate, clearFailures, createSession, isLockedOut, recordFailure } from '../../../lib/auth';
import { homeFor } from '../../../lib/roles';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) {
    return Response.json({ error: 'メールアドレスとパスワードを入力してください' }, { status: 400 });
  }

  const key = email.toLowerCase();
  if (await isLockedOut(key)) {
    return Response.json(
      { error: '試行回数が多すぎます。しばらくしてからもう一度お試しください' },
      { status: 429 }
    );
  }

  const user = await authenticate(email, password);
  if (!user) {
    await recordFailure(key);
    // どちらが間違いかは教えない
    return Response.json({ error: 'メールアドレスまたはパスワードが正しくありません' }, { status: 401 });
  }

  await clearFailures(key);
  await createSession(user.id);
  return Response.json({ user, redirect: homeFor(user.role) });
}

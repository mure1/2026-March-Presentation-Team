import { createHash, randomBytes } from 'node:crypto';
import { cache } from 'react';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { pool } from './db';
import { hasMemberMenu, homeFor, type Role } from './roles';

const COOKIE_NAME = 'kokorobiyori_session';
const SESSION_DAYS = 7;

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  leaderId: number | null;
};

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

// 存在しないメールでも同じ時間がかかるようにするためのダミーハッシュ
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

// ---- ログイン試行の制限（10分間に5回まで。サーバーが複数台でも効くようDBで数える）----
const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 10;

export async function isLockedOut(key: string): Promise<boolean> {
  const { rows } = await pool.query(
    'SELECT 1 FROM login_attempts WHERE key_hash = $1 AND reset_at > now() AND count >= $2',
    [sha256(key), MAX_ATTEMPTS]
  );
  return rows.length > 0;
}
export async function recordFailure(key: string) {
  // 期限切れの記録を掃除してから、1回分を足す
  await pool.query('DELETE FROM login_attempts WHERE reset_at <= now()');
  await pool.query(
    `INSERT INTO login_attempts (key_hash, count, reset_at)
     VALUES ($1, 1, now() + make_interval(mins => $2))
     ON CONFLICT (key_hash) DO UPDATE SET count = login_attempts.count + 1`,
    [sha256(key), WINDOW_MINUTES]
  );
}
export async function clearFailures(key: string) {
  await pool.query('DELETE FROM login_attempts WHERE key_hash = $1', [sha256(key)]);
}

// ---- ログイン / ログアウト ----
export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  await createInitialAdmin(email);
  const { rows } = await pool.query(
    'SELECT id, name, email, role, leader_id, password_hash FROM users WHERE lower(email) = lower($1)',
    [email]
  );
  const u = rows[0];
  const ok = await verifyPassword(password, u?.password_hash ?? DUMMY_HASH);
  if (!u || !ok) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role, leaderId: u.leader_id };
}

// 公開直後の、ユーザーが1人もいないDBに限り、環境変数の内容で最初のスーパーユーザーを作る
async function createInitialAdmin(email: string) {
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD ?? '';
  if (!adminEmail || email.toLowerCase() !== adminEmail) return;
  const { rows } = await pool.query('SELECT 1 FROM users LIMIT 1');
  if (rows.length) return;
  if (adminPassword.length < 12 || adminPassword.length > 72) {
    console.error('INITIAL_ADMIN_PASSWORD は12〜72文字で設定してください');
    return;
  }
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     SELECT '管理者', $1, $2, 'superuser' WHERE NOT EXISTS (SELECT 1 FROM users)
     ON CONFLICT DO NOTHING`,
    [adminEmail, await hashPassword(adminPassword)]
  );
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await pool.query('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [
    userId,
    sha256(token),
    expires,
  ]);
  // 期限切れセッションの掃除
  await pool.query('DELETE FROM sessions WHERE expires_at < now()');
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  store.delete(COOKIE_NAME);
}

// ---- 現在のユーザー ----
// 同じリクエスト内ではDBを1回しか引かないよう cache で包む
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  // pg は接続時に乱数を使う。画面の先読み中に実行されないよう、ここから先はリクエスト時に行う
  await io();
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.leader_id AS "leaderId"
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)]
  );
  return rows[0] ?? null;
});

// ページ用：未ログインなら /login、ロール違いならそのロールのホームへ
export async function requirePageUser(allowed: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (!allowed.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

// メンバー用画面：メンバー、または誰かのメンバーを兼ねているリーダー等
export async function requireMemberPageUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (!hasMemberMenu(user.role, user.leaderId)) redirect(homeFor(user.role));
  return user;
}

// API用：認証・認可に失敗したら Response を返す
export async function requireApiUser(
  allowed: Role[]
): Promise<{ user: SessionUser } | { error: Response }> {
  const user = await getSessionUser();
  if (!user) return { error: Response.json({ error: 'ログインが必要です' }, { status: 401 }) };
  if (!allowed.includes(user.role))
    return { error: Response.json({ error: 'この操作の権限がありません' }, { status: 403 }) };
  return { user };
}

// メンバー機能（気持ちの記録・日報）のAPI用
export async function requireApiMember(): Promise<{ user: SessionUser } | { error: Response }> {
  const user = await getSessionUser();
  if (!user) return { error: Response.json({ error: 'ログインが必要です' }, { status: 401 }) };
  if (!hasMemberMenu(user.role, user.leaderId))
    return { error: Response.json({ error: 'この操作の権限がありません' }, { status: 403 }) };
  return { user };
}

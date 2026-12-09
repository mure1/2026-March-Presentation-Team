import { createHash, randomBytes } from 'node:crypto';
import { cache } from 'react';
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

// ---- ログイン試行の制限（メモリ内。開発用の簡易版。複数台構成ではDB/Redisに移すこと）----
const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000;

export function isLockedOut(key: string): boolean {
  const a = attempts.get(key);
  if (!a) return false;
  if (a.resetAt < Date.now()) {
    attempts.delete(key);
    return false;
  }
  return a.count >= MAX_ATTEMPTS;
}
export function recordFailure(key: string) {
  const a = attempts.get(key);
  if (!a || a.resetAt < Date.now()) attempts.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
  else a.count += 1;
}
export const clearFailures = (key: string) => attempts.delete(key);

// ---- ログイン / ログアウト ----
export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const { rows } = await pool.query(
    'SELECT id, name, email, role, leader_id, password_hash FROM users WHERE lower(email) = lower($1)',
    [email]
  );
  const u = rows[0];
  const ok = await verifyPassword(password, u?.password_hash ?? DUMMY_HASH);
  if (!u || !ok) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role, leaderId: u.leader_id };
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

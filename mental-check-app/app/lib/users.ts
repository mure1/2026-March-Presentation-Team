import { pool } from './db';
import { hashPassword } from './auth';
import { canManage, manageableRoles, type Role } from './roles';

export type UserRow = {
  id: number;
  name: string;
  email: string;
  role: Role;
  leaderId: number | null;
  leaderName: string | null;
  createdAt: string;
};
export type LeaderOption = { id: number; name: string };

// leader_id から所属先リーダーの名前も引く
const SELECT_USER = `SELECT u.id, u.name, u.email, u.role, u.leader_id AS "leaderId",
  l.name AS "leaderName", u.created_at AS "createdAt"
  FROM users u LEFT JOIN users l ON l.id = u.leader_id`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES: Role[] = ['superuser', 'leader', 'member'];

export type Input = {
  name?: unknown;
  email?: unknown;
  role?: unknown;
  password?: unknown;
  leaderId?: unknown;
};

// 入力検証。create=true のときは全項目必須、false（更新）のときは指定された項目のみ検証
export function validate(input: Input, create: boolean) {
  const out: {
    name?: string;
    email?: string;
    role?: Role;
    password?: string;
    leaderId?: number | null;
  } = {};
  const errors: string[] = [];
  const has = (v: unknown) => v !== undefined && v !== null;

  if (create || has(input.name)) {
    const v = typeof input.name === 'string' ? input.name.trim() : '';
    if (!v || v.length > 50) errors.push('名前は1〜50文字で入力してください');
    else out.name = v;
  }
  if (create || has(input.email)) {
    const v = typeof input.email === 'string' ? input.email.trim() : '';
    if (!EMAIL_RE.test(v) || v.length > 254) errors.push('メールアドレスの形式が正しくありません');
    else out.email = v.toLowerCase();
  }
  if (create || has(input.role)) {
    if (typeof input.role !== 'string' || !ROLES.includes(input.role as Role))
      errors.push('ロールが正しくありません');
    else out.role = input.role as Role;
  }
  // 所属先リーダー：未指定=変更しない / null・空 = なし / 数値 = そのリーダー
  if (input.leaderId !== undefined) {
    if (input.leaderId === null || input.leaderId === '') out.leaderId = null;
    else if (Number.isInteger(input.leaderId)) out.leaderId = input.leaderId as number;
    else errors.push('所属先のリーダーが正しくありません');
  }
  // 更新時のパスワードは空文字 = 変更しない
  const pw = typeof input.password === 'string' ? input.password : '';
  if (create || pw !== '') {
    if (pw.length < 8 || pw.length > 72) errors.push('パスワードは8〜72文字で入力してください');
    else out.password = pw;
  }
  return { data: out, errors };
}

export async function listManageable(actorRole: Role): Promise<UserRow[]> {
  const { rows } = await pool.query(
    `${SELECT_USER} WHERE u.role = ANY($1) ORDER BY u.role DESC, u.id`,
    [manageableRoles(actorRole)]
  );
  return rows;
}

// 所属先として選べるリーダー一覧
export async function listLeaders(): Promise<LeaderOption[]> {
  const { rows } = await pool.query(`SELECT id, name FROM users WHERE role = 'leader' ORDER BY id`);
  return rows;
}

export async function getUser(id: number): Promise<UserRow | null> {
  const { rows } = await pool.query(`${SELECT_USER} WHERE u.id = $1`, [id]);
  return rows[0] ?? null;
}

// leader_id が「実在するリーダー」かつ自分自身ではないことを確認
async function checkLeader(leaderId: number | null | undefined, selfId?: number): Promise<string | null> {
  if (leaderId === undefined || leaderId === null) return null;
  if (leaderId === selfId) return '自分自身を所属先にはできません';
  const { rows } = await pool.query(`SELECT 1 FROM users WHERE id = $1 AND role = 'leader'`, [leaderId]);
  return rows[0] ? null : '所属先にはリーダーを指定してください';
}

const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === '23505';

export async function createUser(actorRole: Role, d: ReturnType<typeof validate>['data']) {
  if (!canManage(actorRole, d.role!)) return { status: 403, error: 'このロールのユーザーは作成できません' };
  const leaderErr = await checkLeader(d.leaderId);
  if (leaderErr) return { status: 400, error: leaderErr };
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, leader_id) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [d.name, d.email, await hashPassword(d.password!), d.role, d.leaderId ?? null]
    );
    return { status: 201, user: (await getUser(rows[0].id)) as UserRow };
  } catch (e) {
    if (isUniqueViolation(e)) return { status: 409, error: 'このメールアドレスは既に使われています' };
    throw e;
  }
}

export async function updateUser(
  actorRole: Role,
  target: UserRow,
  d: ReturnType<typeof validate>['data']
) {
  // 今のロールも、変更後のロールも、操作者の管理範囲内であること
  if (!canManage(actorRole, target.role) || (d.role && !canManage(actorRole, d.role)))
    return { status: 403, error: 'このユーザーを編集する権限がありません' };

  const leaderErr = await checkLeader(d.leaderId, target.id);
  if (leaderErr) return { status: 400, error: leaderErr };

  const sets: string[] = [];
  const vals: unknown[] = [];
  const add = (col: string, v: unknown) => {
    vals.push(v);
    sets.push(`${col} = $${vals.length}`);
  };
  if (d.name !== undefined) add('name', d.name);
  if (d.email !== undefined) add('email', d.email);
  if (d.role !== undefined) add('role', d.role);
  if (d.leaderId !== undefined) add('leader_id', d.leaderId);
  if (d.password !== undefined) add('password_hash', await hashPassword(d.password));
  if (!sets.length) return { status: 200, user: target };

  vals.push(target.id);
  try {
    const { rows } = await pool.query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING id`,
      vals
    );
    // リーダーでなくなった場合、そのリーダーを所属先にしていたメンバーは「所属なし」に戻す
    if (d.role !== undefined && target.role === 'leader' && d.role !== 'leader')
      await pool.query('UPDATE users SET leader_id = NULL WHERE leader_id = $1', [target.id]);
    // パスワードやロールを変えたら、そのユーザーの既存セッションは無効にする
    if (d.password !== undefined || d.role !== undefined)
      await pool.query('DELETE FROM sessions WHERE user_id = $1', [target.id]);
    return { status: 200, user: (await getUser(rows[0].id)) as UserRow };
  } catch (e) {
    if (isUniqueViolation(e)) return { status: 409, error: 'このメールアドレスは既に使われています' };
    throw e;
  }
}

export async function deleteUser(actorRole: Role, target: UserRow) {
  if (!canManage(actorRole, target.role))
    return { status: 403, error: 'このユーザーを削除する権限がありません' };
  await pool.query('DELETE FROM users WHERE id = $1', [target.id]);
  return { status: 200 };
}

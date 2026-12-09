// クライアント・サーバー両方から使える、ロールと権限の定義

export type Role = 'superuser' | 'leader' | 'member';

export const ROLE_LABELS: Record<Role, string> = {
  superuser: 'スーパーユーザー',
  leader: 'リーダー',
  member: 'メンバー',
};

// 誰が、どのロールのユーザーを作成・編集・削除できるか（権限はここだけで決める）
//   スーパーユーザー → リーダー、メンバー
//   リーダー         → メンバー
//   メンバー         → なし
// ※ リーダー同士で降格・削除し合うと全員が締め出される恐れがあるため、
//   リーダーの管理はスーパーユーザーに限定している。
const MANAGEABLE: Record<Role, Role[]> = {
  superuser: ['leader', 'member'],
  leader: ['member'],
  member: [],
};

export const manageableRoles = (actor: Role): Role[] => MANAGEABLE[actor];

export const canManage = (actor: Role, target: Role): boolean =>
  MANAGEABLE[actor].includes(target);

export const isAdminRole = (role: Role): boolean => role !== 'member';

// ログイン後の遷移先
export const homeFor = (role: Role): string => (role === 'superuser' ? '/admin/users' : role === 'leader' ? '/admin' : '/');

// メニューの出し分け
//   リーダーメニュー : スーパーユーザー・リーダー
//   メンバーメニュー: メンバー、および「誰かのメンバー（leaderId あり）」でもあるリーダー等
export const hasMemberMenu = (role: Role, leaderId: number | null): boolean =>
  role === 'member' || leaderId !== null;

import type { Role } from './roles';
import { Bell, CalendarDays, Home, MessageCircle, PenLine, UserCog, Users } from 'lucide-react';

// リーダーメニュー（仕様書: メンバー / 質問と回答。「ユーザー管理」は追加分）
export const ADMIN_NAV = [
  { href: '/admin', label: 'メンバー', icon: Users },
  { href: '/admin/questions', label: '質問と回答', icon: MessageCircle },
  { href: '/admin/users', label: 'ユーザー管理', icon: UserCog },
];

// スーパーユーザーはユーザー管理のみ。メンバー一覧・質問と回答はリーダーだけ
export const adminNavFor = (role: Role) =>
  role === 'superuser' ? ADMIN_NAV.filter((n) => n.href === '/admin/users') : ADMIN_NAV;

export const adminMenuTitle = (role: Role) => (role === 'superuser' ? '管理メニュー' : 'リーダーメニュー');

// メンバーメニュー（メンバー画面のタブ ?tab= に対応）
export const MEMBER_NAV = [
  { href: '/?tab=home', label: 'ホーム', icon: Home },
  { href: '/?tab=report', label: '日報', icon: PenLine },
  { href: '/?tab=reflection', label: 'ふりかえり', icon: CalendarDays },
  { href: '/?tab=notifications', label: '通知設定', icon: Bell },
];

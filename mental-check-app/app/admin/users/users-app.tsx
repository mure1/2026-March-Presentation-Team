'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ROLE_LABELS, manageableRoles, type Role } from '../../lib/roles';

type Me = { id: number; name: string; email: string; role: Role };
type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  leaderId: number | null;
  leaderName: string | null;
  createdAt: string;
};
type Leader = { id: number; name: string };

// 'create' = 新規, User = 編集中, null = 閉じている
type FormState = 'create' | User | null;

const ROLE_BADGE: Record<Role, string> = {
  superuser: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
  leader: 'bg-blue-50 text-blue-700 border border-blue-200/80',
  member: 'bg-slate-100 text-slate-600 border border-slate-200/80',
};

export default function UsersApp({
  me,
  initialUsers,
  leaders,
}: {
  me: Me;
  initialUsers: User[];
  leaders: Leader[];
}) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [form, setForm] = useState<FormState>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [toast, setToast] = useState('');

  const roles = manageableRoles(me.role);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const sortUsers = (list: User[]) =>
    [...list].sort((a, b) => (a.role === b.role ? a.id - b.id : a.role < b.role ? 1 : -1));

  return (
    <div>
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm px-5 py-2.5 rounded-full shadow-lg"
        >
          {toast}
        </div>
      )}

      <div>
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">ユーザー管理</h1>
            <p className="text-xs text-slate-500 mt-1">
              {me.role === 'superuser'
                ? 'リーダーとメンバーを追加・編集・削除できます。'
                : 'メンバーを追加・編集・削除できます。'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setForm('create')}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-4 py-2.5 rounded-full shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            ユーザーを追加
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {users.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">ユーザーがまだいません。</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {users.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-blue-50/30 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200/70 text-blue-700 font-semibold text-sm flex items-center justify-center shrink-0">
                    {u.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{u.name}</p>
                    <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    {u.leaderName && (
                      <p className="text-[11px] text-slate-400 truncate">
                        所属先リーダー：{u.leaderName}
                        {u.role === 'leader' && '（メンバーを兼任）'}
                      </p>
                    )}
                  </div>
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${ROLE_BADGE[u.role]}`}>
                    {ROLE_LABELS[u.role]}
                  </span>
                  <button
                    type="button"
                    aria-label={`${u.name}を編集`}
                    onClick={() => setForm(u)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`${u.name}を削除`}
                    onClick={() => setDeleting(u)}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {form && (
        <UserFormModal
          key={form === 'create' ? 'create' : form.id}
          editing={form === 'create' ? null : form}
          roles={roles}
          leaders={leaders}
          me={me}
          onClose={() => setForm(null)}
          onSaved={(saved, isNew) => {
            setUsers((prev) => sortUsers(isNew ? [...prev, saved] : prev.map((u) => (u.id === saved.id ? saved : u))));
            setForm(null);
            showToast(isNew ? 'ユーザーを追加しました' : '変更を保存しました');
          }}
        />
      )}

      {deleting && (
        <DeleteModal
          user={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setUsers((prev) => prev.filter((u) => u.id !== deleting.id));
            setDeleting(null);
            showToast('ユーザーを削除しました');
          }}
        />
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-40 bg-black/30 flex items-center justify-center px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold">{title}</h2>
          <button type="button" aria-label="閉じる" onClick={onClose} className="p-1 text-[#7b8581] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputCls =
  'w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10';

function UserFormModal({
  editing,
  roles,
  leaders,
  me,
  onClose,
  onSaved,
}: {
  editing: User | null;
  roles: Role[];
  leaders: Leader[];
  me: Me;
  onClose: () => void;
  onSaved: (u: User, isNew: boolean) => void;
}) {
  const [name, setName] = useState(editing?.name ?? '');
  const [email, setEmail] = useState(editing?.email ?? '');
  const [role, setRole] = useState<Role>(editing?.role ?? roles[roles.length - 1]);
  // 新規追加でリーダーが操作しているときは、自分を所属先の初期値にする
  const [leaderId, setLeaderId] = useState<string>(
    editing ? String(editing.leaderId ?? '') : me.role === 'leader' ? String(me.id) : ''
  );
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(editing ? `/api/admin/users/${editing.id}` : '/api/admin/users', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role, password, leaderId: leaderId === '' ? null : Number(leaderId) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? '保存に失敗しました');
        setBusy(false);
        return;
      }
      onSaved(data.user, !editing);
    } catch {
      setError('通信に失敗しました。もう一度お試しください');
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? 'ユーザーを編集' : 'ユーザーを追加'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="u-name" className="block text-xs font-bold mb-1.5">名前</label>
          <input id="u-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="u-email" className="block text-xs font-bold mb-1.5">メールアドレス</label>
          <input id="u-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="u-role" className="block text-xs font-bold mb-1.5">ロール</label>
          <select id="u-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={inputCls}>
            {roles.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="u-leader" className="block text-xs font-bold mb-1.5">所属先のリーダー</label>
          <select id="u-leader" value={leaderId} onChange={(e) => setLeaderId(e.target.value)} className={inputCls}>
            <option value="">なし</option>
            {leaders
              .filter((l) => l.id !== editing?.id)
              .map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
          </select>
          <p className="text-[11px] text-[#858e8a] mt-1">
            {role === 'leader'
              ? '選ぶと、このリーダーはそのリーダーのメンバーも兼ねます（メンバー用メニューも使えます）。'
              : 'このメンバーを担当するリーダーです。'}
          </p>
        </div>
        <div>
          <label htmlFor="u-pw" className="block text-xs font-bold mb-1.5">
            {editing ? '新しいパスワード' : 'パスワード'}
          </label>
          <input
            id="u-pw"
            type="password"
            autoComplete="new-password"
            required={!editing}
            minLength={editing ? undefined : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
          <p className="text-[11px] text-[#858e8a] mt-1">
            {editing ? '変更する場合のみ入力（8文字以上）。変更するとログイン中の端末はログアウトされます。' : '8文字以上'}
          </p>
        </div>

        {error && (
          <p role="alert" className="text-xs text-[#a14a3c] bg-[#fbeeea] rounded-lg px-3 py-2 whitespace-pre-line">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm font-semibold text-[#5c6662] rounded-full hover:bg-[#f1f1ed] cursor-pointer">
            キャンセル
          </button>
          <button type="submit" disabled={busy} className="px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-full cursor-pointer transition-colors">
            {busy ? '保存中…' : '保存'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteModal({ user, onClose, onDeleted }: { user: User; onClose: () => void; onDeleted: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setError((await res.json()).error ?? '削除に失敗しました');
        setBusy(false);
        return;
      }
      onDeleted();
    } catch {
      setError('通信に失敗しました。もう一度お試しください');
      setBusy(false);
    }
  };

  return (
    <Modal title="ユーザーを削除" onClose={onClose}>
      <p className="text-sm leading-relaxed">
        <b>{user.name}</b>（{ROLE_LABELS[user.role]}）を削除します。
        <br />
        このユーザーの気持ちの記録と日報も、すべて削除され、元に戻せません。
      </p>
      {error && (
        <p role="alert" className="mt-3 text-xs text-[#a14a3c] bg-[#fbeeea] rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-5">
        <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm font-semibold text-[#5c6662] rounded-full hover:bg-[#f1f1ed] cursor-pointer">
          キャンセル
        </button>
        <button type="button" onClick={remove} disabled={busy} className="px-5 py-2.5 text-sm font-bold text-white bg-[#b4503f] hover:bg-[#9a4234] disabled:opacity-60 rounded-full cursor-pointer">
          {busy ? '削除中…' : '削除する'}
        </button>
      </div>
    </Modal>
  );
}

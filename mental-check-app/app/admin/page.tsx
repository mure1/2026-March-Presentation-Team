import { Suspense } from 'react';
import { requirePageUser } from '../lib/auth';
import { pool } from '../lib/db';
import { ROLE_LABELS, type Role } from '../lib/roles';

export default function MembersPage() {
  return (
    <Suspense fallback={null}>
      <MembersList />
    </Suspense>
  );
}

type Row = { id: number; name: string; role: Role; email: string };

// 仕様書の「メンバー一覧」のダミー版。担当メンバー（所属先が自分の人）を実データで並べる。
// 気持ち・推移・提出率は、記録の保存を作ってから実データにする
async function MembersList() {
  const me = await requirePageUser(['leader']);
  const { rows } = await pool.query<Row>(
    `SELECT id, name, role, email FROM users WHERE leader_id = $1 ORDER BY id`,
    [me.id]
  );

  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-bold">メンバー一覧</h1>
      <p className="text-xs text-[#858e8a] mt-1">
        {me.role === 'superuser' ? '全員を表示しています。' : 'あなたが担当しているメンバーです。'}
      </p>

      <div className="grid grid-cols-2 gap-3 mt-5">
        {[
          ['担当メンバー', `${rows.length}`, '人'],
          ['声をかけたいメンバー', '—', ''],
        ].map(([label, value, unit]) => (
          <div key={label} className="bg-white rounded-2xl border border-[#ecebe6] p-4">
            <p className="text-xs text-[#858e8a]">{label}</p>
            <p className="text-2xl font-bold mt-1">
              {value}
              <span className="text-sm font-medium text-[#858e8a] ml-1">{unit}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#ecebe6] mt-4 overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#858e8a]">担当メンバーはまだいません。</p>
        ) : (
          <ul className="divide-y divide-[#efeee9]">
            {rows.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5">
                <div className="w-9 h-9 rounded-full bg-[#e3f1ec] text-[#2f7d64] font-semibold text-sm flex items-center justify-center shrink-0">
                  {u.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{u.name}</p>
                  <p className="text-xs text-[#8a938f] truncate">{ROLE_LABELS[u.role]}</p>
                </div>
                <span className="text-xs text-[#9aa29e] hidden sm:block">最新の気持ち・推移・提出率は準備中</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

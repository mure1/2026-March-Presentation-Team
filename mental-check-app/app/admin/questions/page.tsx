import { Suspense } from 'react';
import { requirePageUser } from '../../lib/auth';

// 仕様書の「質問と回答」のダミー画面（質問の送信・回答の表示は未実装）
export default function QuestionsPage() {
  return (
    <Suspense fallback={null}>
      <Questions />
    </Suspense>
  );
}

async function Questions() {
  await requirePageUser(['leader']); // スーパーユーザーはユーザー管理のみ
  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-bold">質問と回答</h1>
      <p className="text-xs text-[#858e8a] mt-1">メンバーへ送った質問と、その回答がここに並びます。</p>
      <div className="bg-white rounded-2xl border border-[#ecebe6] mt-5 p-10 text-center">
        <p className="text-sm font-semibold text-[#5c6662]">準備中です</p>
        <p className="text-xs text-[#8a938f] mt-2">質問の送信と回答の表示は、これから作ります。</p>
      </div>
    </div>
  );
}

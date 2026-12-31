import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

// 開発時のホットリロードでPoolが増えないよう globalThis に保持する
const globalForPg = globalThis as unknown as { pgPool?: Pool };

function createPool() {
  const p = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  // Neon は使われないと停止して接続を切る。ここで受けないとサーバーごと落ちる（次の処理では自動で再接続される）
  p.on('error', (e) => console.error('待機中のDB接続が切れました', e.message));
  // Vercel で関数が休止する前に、待機中の接続を閉じる（Vercel 以外では何もしない）
  attachDatabasePool(p);
  return p;
}

export const pool = globalForPg.pgPool ?? createPool();

if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;

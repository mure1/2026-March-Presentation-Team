// Vercel の本番ビルドのときだけ、公開前にマイグレーションを適用する（vercel.json から使う）
import { spawnSync } from 'node:child_process';

if (process.env.VERCEL_ENV !== 'production') {
  console.log('本番ビルドではないため、マイグレーションは行いません');
  process.exit(0);
}
// マイグレーションの排他制御には、プールを通らない直接の接続が必要
if (!process.env.DATABASE_URL_UNPOOLED) {
  console.error('DATABASE_URL_UNPOOLED が未設定です（README の「公開する」を参照）');
  process.exit(1);
}
const r = spawnSync(
  process.execPath,
  ['node_modules/node-pg-migrate/bin/node-pg-migrate.js', '-m', 'db/migrations', '-d', 'DATABASE_URL_UNPOOLED', 'up'],
  { stdio: 'inherit' }
);
process.exit(r.status ?? 1);

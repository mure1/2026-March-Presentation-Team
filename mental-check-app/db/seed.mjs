// 開発用シードの投入: npm run db:seed（DATABASE_URL は .env から読む）
import { readFileSync } from 'node:fs';
import pg from 'pg';

process.loadEnvFile?.('.env');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL が未設定です（.env を確認してください）');
if (process.env.NODE_ENV === 'production') throw new Error('本番ではシードを流せません');

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(readFileSync(new URL('./seed.sql', import.meta.url), 'utf8'));
  console.log('シードを投入しました');
} finally {
  await client.end();
}

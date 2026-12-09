This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

---

## 開発環境（DB・メール・ログイン）

```bash
cp .env.example .env
docker compose up -d      # Postgres(5433) と Mailpit(Web UI: http://localhost:8025)
npm run db:migrate        # テーブル作成（初回、およびマイグレーション追加後）
npm run db:seed           # 開発用アカウントの投入（何度流しても重複しない）
npm run dev               # http://localhost:3000
```

### DB マイグレーション（node-pg-migrate）

SQL は `db/migrations/` に置きます。`-- Up Migration` と `-- Down Migration` の2つを書いてください。

| コマンド | 内容 |
|---|---|
| `npm run db:create -- 名前` | 新しいマイグレーションの雛形を作る |
| `npm run db:migrate` | 未適用のものを適用する |
| `npm run db:rollback` | 直近の1件を戻す |
| `npm run db:reset` | 全部戻して、再適用とシード投入をする（データは消える） |

- 適用済みの記録は `pgmigrations` テーブルにあります。適用済みのファイルは書き換えず、変更は新しいファイルで足してください。
- 開発用シードは `db/seed.sql` です。本番では流さないでください。
- 以前の `db/init` 方式の DB が残っている場合は、`docker compose down -v` で作り直してから `db:migrate` と `db:seed` を実行してください。

### ログイン（開発用シードアカウント。パスワードはすべて `password123`）

| ロール | メールアドレス | ログイン後 | メニュー・できること |
|---|---|---|---|
| スーパーユーザー | super@example.com | /admin/users | ユーザー管理のみ。リーダー・メンバーの追加／編集／削除 |
| リーダー（兼任なし） | leader@example.com（山本 恵子） | /admin | リーダーメニュー。メンバーの追加／編集／削除 |
| リーダー（メンバー兼任） | leader2@example.com（鈴木 大輔） | /admin | リーダーメニュー + メンバーメニュー（山本さんのメンバーでもあるため） |
| メンバー | member@example.com（佐藤 さくら） | / | メンバーメニュー（気持ちの記録・日報） |

### 「メンバーを兼ねるリーダー」

ユーザー管理の「所属先のリーダー」(`users.leader_id`)が設定されたユーザーは、そのリーダーのメンバーでもあります。
リーダーにこれを設定すると、リーダーメニューに加えてメンバーメニューも使えます（画面内のメニューから行き来できます）。
リーダーメニューの「メンバー」「質問と回答」はダミー画面です（一覧は所属先が自分のユーザーを表示）。

- 権限の定義は `app/lib/roles.ts` の `MANAGEABLE` だけで決まります。
- リーダーの管理（作成・降格・削除）はスーパーユーザーのみです。リーダー同士で締め出し合う事故を防ぐためです。
- 本番では seed のアカウントを削除し、`LEADER_EMAIL` と SMTP 設定を変更してください。

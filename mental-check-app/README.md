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
- 日報のメールは、所属先のリーダーに届きます。所属先がない人の分だけ `LEADER_EMAIL` に送ります。

---

## 公開する（Vercel + Neon。無料）

Vercel の無料版（Hobby）は、個人または非商用の利用に限られます。報酬の出ない勉強会などが前提です。
無料の公開先なので、**実在の人の記録は入れず、架空のデータだけ**を使ってください。

### 1. DB を作る（Neon）

1. [Neon](https://neon.com) に登録し、リージョン **AWS Asia Pacific (Singapore)** でプロジェクトを作ります（アプリ側も `vercel.json` でシンガポールにしてあります）。
2. **Connect** から接続文字列を2つ控えます。**Connection pooling** がオンのものと、オフのものです。

### 2. Vercel につなぐ

このフォルダ（`mental-check-app`）で実行します。質問には、基本そのまま Enter で構いません。

```bash
npx vercel login
```

```bash
npx vercel link
```

### 3. 環境変数を登録する

Vercel の管理画面の **Settings > Environment Variables** で、**Production** だけに登録します。
値はチャットやソースコードに書かないでください。

| 名前 | 必須 | 内容 |
|---|---|---|
| `DATABASE_URL` | ○ | Neon の接続文字列（pooling オン） |
| `DATABASE_URL_UNPOOLED` | ○ | Neon の接続文字列（pooling オフ）。テーブル作成に使う |
| `INITIAL_ADMIN_EMAIL` | ○ | 最初のスーパーユーザーのメールアドレス |
| `INITIAL_ADMIN_PASSWORD` | ○ | そのパスワード（12〜72文字） |
| `SMTP_HOST` | メールを使うなら | Gmail なら `smtp.gmail.com`。未設定なら日報は保存だけして、メールは送らない |
| `SMTP_PORT` | | `587`（省略時）か `465` |
| `SMTP_USER` / `SMTP_PASS` | メールを使うなら | Gmail のアドレスと「アプリ パスワード」（通常のパスワードは不可。2段階認証が必要） |
| `MAIL_FROM` | | 差出人。省略時は `SMTP_USER` |
| `LEADER_EMAIL` | | 所属先のリーダーがいない人の日報の送り先 |

### 4. 公開する

```bash
npx vercel --prod
```

テーブルの作成（マイグレーション）は、本番のビルド中に自動で行われます。表示された URL を開いてください。

### 5. 公開後

1. `INITIAL_ADMIN_EMAIL` のアドレスでログインします。ユーザーが1人もいないときだけ、この管理者が作られます。
2. ユーザー管理でリーダー、メンバーの順に追加します。メールを試すなら、リーダーには実際に受信できる自分のアドレスを使います。
3. ログインできたら、`INITIAL_ADMIN_PASSWORD` は消して構いません。

更新するときは、もう一度 `npx vercel --prod` を実行します。開発用シード（`db:seed`）は本番に流さないでください。

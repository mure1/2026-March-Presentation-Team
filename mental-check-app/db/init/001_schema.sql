-- パスワードのハッシュ化（bcrypt）に使う。seed用。アプリ側は bcryptjs で検証する
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('superuser', 'leader', 'member')),
  -- 所属先のリーダー。リーダー自身が設定されている場合は「メンバーを兼任している」扱いになる
  leader_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (leader_id IS NULL OR leader_id <> id)
);

-- メールアドレスは大文字小文字を区別せず一意にする（アプリ側でも小文字で保存）
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));

-- ログインセッション（Cookieにはトークン本体、DBにはそのハッシュを保存）
CREATE TABLE sessions (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_id_idx ON sessions(user_id);

CREATE TABLE mood_records (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mood        TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE daily_reports (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_date DATE NOT NULL,
  mood        TEXT NOT NULL,
  work_time   TEXT NOT NULL,
  goal_eval   TEXT NOT NULL,
  good_point  TEXT NOT NULL DEFAULT '',
  issue_point TEXT NOT NULL DEFAULT '',
  other_note  TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, report_date)
);

-- 開発用シード（パスワードはすべて password123。本番では必ず変更すること）
INSERT INTO users (name, email, password_hash, role) VALUES
  ('管理 太郎',   'super@example.com',   crypt('password123', gen_salt('bf', 10)), 'superuser'),
  ('山本 恵子',   'leader@example.com',  crypt('password123', gen_salt('bf', 10)), 'leader'),
  ('鈴木 大輔',   'leader2@example.com', crypt('password123', gen_salt('bf', 10)), 'leader'),
  ('佐藤 さくら', 'member@example.com',  crypt('password123', gen_salt('bf', 10)), 'member');

-- 佐藤さんは山本さんの担当メンバー。鈴木さんもリーダーだが、山本さんのメンバーを兼ねる
UPDATE users SET leader_id = (SELECT id FROM users WHERE email = 'leader@example.com')
 WHERE email IN ('member@example.com', 'leader2@example.com');

-- 開発用シード（パスワードはすべて password123。本番では必ず変更すること）
INSERT INTO users (name, email, password_hash, role) VALUES
  ('管理 太郎',   'super@example.com',   crypt('password123', gen_salt('bf', 10)), 'superuser'),
  ('山本 恵子',   'leader@example.com',  crypt('password123', gen_salt('bf', 10)), 'leader'),
  ('鈴木 大輔',   'leader2@example.com', crypt('password123', gen_salt('bf', 10)), 'leader'),
  ('佐藤 さくら', 'member@example.com',  crypt('password123', gen_salt('bf', 10)), 'member')
ON CONFLICT (email) DO NOTHING;

-- 佐藤さんは山本さんの担当メンバー。鈴木さんもリーダーだが、山本さんのメンバーを兼ねる
UPDATE users SET leader_id = (SELECT id FROM users WHERE email = 'leader@example.com')
 WHERE email IN ('member@example.com', 'leader2@example.com');

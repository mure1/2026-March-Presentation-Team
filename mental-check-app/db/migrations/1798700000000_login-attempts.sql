-- Up Migration
-- ログイン失敗の回数。サーバーが複数台に分かれても数えられるようDBに置く
CREATE TABLE login_attempts (
  key_hash TEXT PRIMARY KEY, -- メールアドレスのハッシュ
  count    INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL
);

-- Down Migration
DROP TABLE IF EXISTS login_attempts;

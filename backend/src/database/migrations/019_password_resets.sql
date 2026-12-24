CREATE TABLE password_resets (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  token_version INTEGER NOT NULL,
  issued_at INTEGER NOT NULL
);
CREATE TRIGGER invalidate_password_reset AFTER UPDATE OF password_hash, email, role_id, is_active, token_version ON users
BEGIN
  DELETE FROM password_resets WHERE user_id = NEW.id;
END;

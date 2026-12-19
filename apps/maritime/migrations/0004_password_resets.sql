-- Password reset links. Like sessions, only the SHA-256 of the token is stored; the token
-- itself only exists in the emailed link. A link is single use and expires after an hour.
CREATE TABLE password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX password_resets_user ON password_resets(user_id);

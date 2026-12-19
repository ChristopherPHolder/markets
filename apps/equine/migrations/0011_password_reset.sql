-- Forgotten passwords. Like sessions, only the SHA-256 of a reset token is stored; the token
-- itself only exists in the emailed link. A link works once and for an hour, and using it (or
-- changing the password) removes every link of that account.
CREATE TABLE password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX password_resets_user ON password_resets(user_id);

-- Reset requests, to limit them per email address and per IP: one row per request and key,
-- `email:<address>` or `ip:<address>`, whether or not an account has that email.
CREATE TABLE password_reset_requests (
  key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX password_reset_requests_key ON password_reset_requests(key, created_at);

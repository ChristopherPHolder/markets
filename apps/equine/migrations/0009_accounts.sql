-- Accounts and selling: anyone can sign up, open their own store, list jumpers and vehicles,
-- show their horses and news, and open a stand in the village. Everything a seller makes
-- starts as a draft and shows on the site once they publish it. New sellers are `demo = 0`,
-- so the demo migrations (which delete `demo = 1` rows only) never touch them.

-- Drafts: horses, posts, stands and products are published unless their owner says otherwise.
ALTER TABLE horses ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('published', 'draft'));
ALTER TABLE posts ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('published', 'draft'));
ALTER TABLE shops ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('published', 'draft'));
ALTER TABLE products ADD COLUMN status TEXT NOT NULL DEFAULT 'published'
  CHECK (status IN ('published', 'draft'));

-- The seller who runs a stand. NULL for the demo stands; one stand per seller.
ALTER TABLE shops ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX shops_user ON shops(user_id) WHERE user_id IS NOT NULL;

-- When a seller last changed a listing; also orders their drafts.
CREATE INDEX listings_user_updated ON listings(user_id, updated_at DESC);

-- Photos uploaded by sellers, resized in their browser (at most 1600 px, JPEG), kept in D1
-- and served at /api/uploads/<id>. Listings, horses, posts, stands and products store
-- those URLs in their `images` (or `cover`, `image`) columns.
CREATE TABLE uploads (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  bytes BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX uploads_user ON uploads(user_id, created_at DESC);

-- Failed sign-ins per email, to slow down password guessing.
CREATE TABLE sign_in_attempts (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  failures INTEGER NOT NULL DEFAULT 0,
  -- When the current window of failures started.
  window_start TEXT NOT NULL
);

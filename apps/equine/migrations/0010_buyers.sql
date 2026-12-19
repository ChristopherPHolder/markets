-- Buyer tools: enquiries to sellers, the watchlist and saved searches. Equine sells nothing:
-- an enquiry goes from a buyer to the stable, dealer or stand that listed the horse, vehicle
-- or product, and Equine only passes it on.

-- A conversation between one buyer and one seller about one listing, horse or stand.
-- `subject_key` is "listing:<id>", "horse:<id>" or "shop:<id>"; `buyer_key` is the buyer's
-- user id when they wrote signed in, or "email:<address>" when they didn't. Signed-in and
-- anonymous messages from the same address stay apart, since emails aren't verified.
CREATE TABLE enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('listing', 'horse', 'shop')),
  listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
  horse_id INTEGER REFERENCES horses(id) ON DELETE SET NULL,
  shop_id INTEGER REFERENCES shops(id) ON DELETE SET NULL,
  -- What it was about, as it was called when the buyer wrote, and where it lived.
  subject_title TEXT NOT NULL,
  subject_path TEXT NOT NULL,
  -- The seller. NULL for the demo stands, which nobody runs.
  seller_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  -- A demo seller is fictional: the enquiry is kept but nobody reads it.
  demo INTEGER NOT NULL DEFAULT 0,
  buyer_key TEXT NOT NULL,
  buyer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL COLLATE NOCASE,
  buyer_phone TEXT,
  -- When each side last opened the thread; their unread messages are the other side's newer ones.
  seller_read_at TEXT,
  buyer_read_at TEXT,
  last_message_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (subject_key, buyer_key)
);
CREATE INDEX enquiries_seller ON enquiries(seller_id, last_message_at DESC);
CREATE INDEX enquiries_buyer ON enquiries(buyer_id, last_message_at DESC);

CREATE TABLE enquiry_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  enquiry_id INTEGER NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  author TEXT NOT NULL CHECK (author IN ('buyer', 'seller')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX enquiry_messages_thread ON enquiry_messages(enquiry_id, created_at);

-- Messages sent per IP address (its SHA-256) and per email, to slow down spam.
CREATE TABLE message_events (
  key TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX message_events_key ON message_events(key, at);

-- A signed-in buyer's watchlist (signed-out buyers keep theirs in the browser). An item is
-- a listing ("listing", its slug), a horse in a store ("horse", the stable's slug and the
-- horse's) or a village product ("product", the stand's slug and the product's). What it
-- cost and whether it was available when saved, to show what changed since.
CREATE TABLE watchlist (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('listing', 'horse', 'product')),
  parent TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL,
  -- In euros, for listings and products; NULL when on request.
  saved_price REAL,
  saved_status TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, kind, parent, slug)
);
CREATE INDEX watchlist_user ON watchlist(user_id, created_at DESC);

-- Searches a buyer saved: the search page's query string, a name they can change, and when
-- they last ran it, so the account shows how many listings are new since. `last_seen_at`
-- is also what an email alert would compare against.
CREATE TABLE saved_searches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('horses', 'transport')),
  name TEXT NOT NULL,
  query TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX saved_searches_user ON saved_searches(user_id, created_at DESC);

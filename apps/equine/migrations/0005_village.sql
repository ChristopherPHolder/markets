-- The village: stands at the show ground that sell tack, rider wear, horse care, feed and
-- gifts, each a small shop with its own products. Prices are in euros, VAT included.
-- Orders are not stored: the village runs in test mode and keeps no personal data.

CREATE TABLE shops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('saddlery', 'rider', 'horse-care', 'feed', 'stable', 'lifestyle')),
  -- Tagline and about text are in `language`.
  tagline TEXT NOT NULL DEFAULT '',
  about TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  country TEXT NOT NULL,
  city TEXT,
  logo TEXT,
  cover TEXT,
  -- JSON PhotoCredit for a cover that isn't the stand's own.
  cover_credit TEXT,
  -- Where the stand is on the show ground, e.g. "B 14".
  stand TEXT NOT NULL,
  -- JSON array of language codes the stand answers in.
  languages TEXT NOT NULL DEFAULT '[]',
  founded INTEGER,
  website TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  rating REAL,
  review_count INTEGER NOT NULL DEFAULT 0,
  -- Delivery, in euros and working days.
  shipping_fee REAL NOT NULL DEFAULT 0,
  free_shipping_over REAL,
  ship_days_min INTEGER NOT NULL DEFAULT 2,
  ship_days_max INTEGER NOT NULL DEFAULT 5,
  -- JSON array of country codes it ships to; empty: worldwide.
  ships_to TEXT NOT NULL DEFAULT '[]',
  return_days INTEGER NOT NULL DEFAULT 14,
  -- Order on the village map (lowest first).
  position INTEGER NOT NULL DEFAULT 0,
  demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  -- Unique within the stand: /village/<shop>/<slug>.
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  department TEXT NOT NULL,
  price REAL NOT NULL,
  -- The price before a reduction; NULL when not reduced.
  was_price REAL,
  -- JSON arrays: image URLs, PhotoCredits, and options [{"name":"size","values":["S","M"]}].
  images TEXT NOT NULL DEFAULT '[]',
  photo_credits TEXT NOT NULL DEFAULT '[]',
  options TEXT NOT NULL DEFAULT '[]',
  -- A monogram can be added for this fee; NULL: no personalisation.
  monogram_fee REAL,
  -- Units in stock; NULL: made to order, in `make_days` working days.
  stock INTEGER,
  make_days INTEGER,
  featured INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (shop_id, slug)
);
CREATE INDEX products_department ON products(department, featured DESC, position);
CREATE INDEX products_shop ON products(shop_id, position);

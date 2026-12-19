-- Seller stores: every seller has a store page; breeders and stables show their horses,
-- with competition records, and post news.

-- The store's header and about text. `bio` and `tagline` are in `bio_language`.
ALTER TABLE users ADD COLUMN tagline TEXT;
ALTER TABLE users ADD COLUMN bio_language TEXT NOT NULL DEFAULT 'en';
ALTER TABLE users ADD COLUMN cover TEXT;
-- JSON PhotoCredit for a cover photo that isn't the seller's own.
ALTER TABLE users ADD COLUMN cover_credit TEXT;
ALTER TABLE users ADD COLUMN region TEXT;
ALTER TABLE users ADD COLUMN city TEXT;
ALTER TABLE users ADD COLUMN founded INTEGER;

-- A seller's horses, for sale or not: stallions at stud, broodmares, sport horses...
CREATE TABLE horses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Unique within the seller's store: /sellers/<seller>/horses/<slug>.
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('stallion', 'broodmare', 'sport', 'youngster', 'retired')),
  breed TEXT,
  studbook TEXT,
  sex TEXT CHECK (sex IN ('mare', 'gelding', 'stallion')),
  birth_year INTEGER,
  height_cm REAL,
  color TEXT,
  sire TEXT,
  dam TEXT,
  dam_sire TEXT,
  disciplines TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  images TEXT NOT NULL DEFAULT '[]',
  photo_credits TEXT NOT NULL DEFAULT '[]',
  -- Order in the store (lowest first).
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, slug)
);

-- A horse's competition record.
CREATE TABLE horse_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  horse_id INTEGER NOT NULL REFERENCES horses(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  event TEXT NOT NULL,
  country TEXT,
  discipline TEXT NOT NULL,
  -- The class or level as the show names it, e.g. "1.35 m", "Grand Prix", "CEI2* 120 km".
  class TEXT,
  -- 1 for a win; NULL when not placed or not ranked.
  placing INTEGER,
  -- Score, time or penalties as published, e.g. "72.4 %", "0 / 38.21 s".
  score TEXT
);
CREATE INDEX horse_results_horse ON horse_results(horse_id, date DESC);

-- A seller's news.
CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  image TEXT,
  photo_credits TEXT NOT NULL DEFAULT '[]',
  -- The horse the post is about, if any.
  horse_id INTEGER REFERENCES horses(id) ON DELETE SET NULL,
  published_at TEXT NOT NULL,
  UNIQUE (user_id, slug)
);
CREATE INDEX posts_user ON posts(user_id, published_at DESC);

-- A listing for one of the seller's horses links to its profile.
ALTER TABLE listings ADD COLUMN horse_id INTEGER REFERENCES horses(id) ON DELETE SET NULL;
CREATE INDEX listings_horse ON listings(horse_id);

-- Sellers: private owners, breeders, dealers and stables.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT UNIQUE COLLATE NOCASE,
  password_hash TEXT,
  seller_type TEXT NOT NULL DEFAULT 'private' CHECK (seller_type IN ('private', 'breeder', 'dealer', 'stable')),
  country TEXT,
  avatar TEXT,
  bio TEXT,
  phone TEXT,
  website TEXT,
  -- JSON array of language codes the seller answers in, e.g. ["de","en"].
  languages TEXT NOT NULL DEFAULT '[]',
  -- Identity checked by the site.
  verified INTEGER NOT NULL DEFAULT 0,
  -- Sample sellers of the demo listings.
  demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE sessions (
  -- SHA-256 of the session token; the token itself only lives in the visitor's cookie.
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Horses, tack, transport and property. Horse columns are NULL for the other categories.
CREATE TABLE listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  sale_status TEXT NOT NULL DEFAULT 'available' CHECK (sale_status IN ('available', 'reserved', 'sold')),
  category TEXT NOT NULL CHECK (category IN ('horses', 'tack', 'transport', 'property')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  -- The language the seller wrote the title and description in.
  language TEXT NOT NULL DEFAULT 'en',
  -- NULL price: on request. price_eur is the price in euros at the rates when it was saved,
  -- for filtering and sorting across currencies.
  price REAL,
  currency TEXT NOT NULL DEFAULT 'EUR',
  price_eur REAL,
  country TEXT NOT NULL,
  region TEXT,
  city TEXT,
  -- Horses
  horse_name TEXT,
  breed TEXT,
  studbook TEXT,
  sex TEXT CHECK (sex IN ('mare', 'gelding', 'stallion')),
  birth_year INTEGER,
  height_cm REAL,
  color TEXT,
  disciplines TEXT NOT NULL DEFAULT '[]',
  level TEXT,
  suitability TEXT NOT NULL DEFAULT '[]',
  sire TEXT,
  dam TEXT,
  dam_sire TEXT,
  xrays INTEGER,
  vet_check INTEGER,
  -- Tack, transport and property
  condition TEXT CHECK (condition IN ('new', 'used')),
  -- JSON arrays
  images TEXT NOT NULL DEFAULT '[]',
  videos TEXT NOT NULL DEFAULT '[]',
  photo_credits TEXT NOT NULL DEFAULT '[]',
  -- Small image for cards (defaults to the first image).
  thumbnail TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  demo INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX listings_browse ON listings(status, category, created_at DESC);
CREATE INDEX listings_user ON listings(user_id);
CREATE INDEX listings_breed ON listings(breed);
CREATE INDEX listings_country ON listings(country);
CREATE INDEX listings_price ON listings(price_eur);

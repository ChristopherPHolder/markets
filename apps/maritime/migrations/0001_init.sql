-- Users: private sellers, brokers and distributors. Imported users have no credentials.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT UNIQUE COLLATE NOCASE,
  password_hash TEXT,
  account_type TEXT NOT NULL DEFAULT 'particular' CHECK (account_type IN ('particular', 'empresarial', 'broker', 'distribuidor')),
  avatar TEXT,
  description TEXT,
  phone TEXT,
  whatsapp INTEGER NOT NULL DEFAULT 0,
  marketing INTEGER NOT NULL DEFAULT 0,
  facebook TEXT,
  instagram TEXT,
  tiktok TEXT,
  website TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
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

CREATE TABLE listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  listing_type TEXT NOT NULL CHECK (listing_type IN ('embarcaciones-venta', 'motores', 'articulos-marinos')),
  category TEXT NOT NULL,
  price REAL,
  currency TEXT CHECK (currency IN ('MXN', 'USD')),
  condition TEXT CHECK (condition IN ('nuevo', 'usado')),
  brand TEXT,
  model TEXT,
  boat_type TEXT,
  state TEXT,
  city TEXT,
  year INTEGER,
  length_ft REAL,
  fuel TEXT,
  engine_brand TEXT,
  engine_hours REAL,
  horsepower TEXT,
  -- JSON arrays / objects
  equipment TEXT NOT NULL DEFAULT '[]',
  images TEXT NOT NULL DEFAULT '[]',
  -- Small image for cards (defaults to the first image).
  thumbnail TEXT,
  extra TEXT NOT NULL DEFAULT '{}',
  featured INTEGER NOT NULL DEFAULT 0,
  -- Badge shown on the card: 'en-venta' (for sale) or 'vendido' (sold).
  sale_status TEXT CHECK (sale_status IN ('en-venta', 'vendido')),
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX listings_status_created ON listings(status, created_at DESC);
CREATE INDEX listings_user ON listings(user_id);
CREATE INDEX listings_category ON listings(category);
CREATE INDEX listings_type ON listings(listing_type);

CREATE TABLE posts (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  published_at TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  image TEXT,
  categories TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, listing_id)
);

-- Messages from buyers to the seller of a listing.
CREATE TABLE listing_messages (
  id TEXT PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX listing_messages_seller ON listing_messages(seller_id, created_at DESC);

-- Messages from the site-wide contact form.
CREATE TABLE contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

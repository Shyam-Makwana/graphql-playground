CREATE TABLE studios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  founded INTEGER NOT NULL
);

CREATE TABLE games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  studio_id INTEGER NOT NULL REFERENCES studios(id),
  genre TEXT NOT NULL,
  release_year INTEGER NOT NULL,
  platforms TEXT NOT NULL DEFAULT '[]',
  summary TEXT NOT NULL DEFAULT ''
);

CREATE TABLE authors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  handle TEXT NOT NULL UNIQUE,
  verified INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL
);

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX games_studio ON games(studio_id);
CREATE INDEX reviews_game ON reviews(game_id);
CREATE INDEX reviews_author ON reviews(author_id);

-- Anonymous daily counts per operation, kept across resets.
CREATE TABLE usage_daily (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  operation TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, operation)
);

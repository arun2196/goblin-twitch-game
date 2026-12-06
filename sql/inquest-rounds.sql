CREATE TABLE IF NOT EXISTS inquest_summons (
  username TEXT PRIMARY KEY REFERENCES players(username),
  pledged_at INTEGER NOT NULL,
  fee INTEGER NOT NULL CHECK (fee >= 0)
);

CREATE TABLE IF NOT EXISTS inquest_rounds (
  id TEXT PRIMARY KEY,
  mystery_key TEXT NOT NULL REFERENCES inquest_mysteries(mystery_key),
  started_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','solved')),
  fee INTEGER NOT NULL CHECK (fee >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS inquest_one_active_round
ON inquest_rounds(status) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS inquest_summoners (
  round_id TEXT NOT NULL REFERENCES inquest_rounds(id),
  username TEXT NOT NULL REFERENCES players(username),
  PRIMARY KEY (round_id, username)
);

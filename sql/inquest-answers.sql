CREATE TABLE IF NOT EXISTS inquest_answers (
  round_id TEXT NOT NULL REFERENCES inquest_rounds(id),
  receipt TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  entry TEXT NOT NULL,
  correct INTEGER NOT NULL CHECK (correct IN (0,1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (round_id, username, entry)
);
CREATE UNIQUE INDEX IF NOT EXISTS inquest_one_winner
  ON inquest_answers(round_id) WHERE correct=1;


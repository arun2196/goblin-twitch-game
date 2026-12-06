CREATE TABLE IF NOT EXISTS inquest_questions (
  id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL REFERENCES inquest_rounds(id),
  username TEXT NOT NULL,
  question TEXT NOT NULL,
  reply TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS inquest_questions_by_viewer
  ON inquest_questions(round_id, username);

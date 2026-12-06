CREATE TABLE IF NOT EXISTS inquest_timeouts (
  round_id TEXT PRIMARY KEY REFERENCES inquest_rounds(id),
  retry_at INTEGER NOT NULL DEFAULT 0,
  claim TEXT,
  sent INTEGER NOT NULL DEFAULT 0
);

-- Both the minute timer and a fresh summon can discover an expired round.
CREATE TRIGGER IF NOT EXISTS inquest_queue_timeout
AFTER UPDATE OF status ON inquest_rounds
WHEN OLD.status='active' AND NEW.status='expired'
BEGIN
  INSERT INTO inquest_timeouts(round_id) VALUES(NEW.id);
END;

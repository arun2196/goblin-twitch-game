import { INQUEST } from "./inquestConfig.js";
const required = INQUEST.requiredSummoners;

export async function summonWitness(db, username, fee) {
  const id = crypto.randomUUID();
  const sql = (query, ...args) => {
    const statement = db.prepare(query);
    return args.length ? statement.bind(...args) : statement;
  };

  // Winning answers record the actual solve time. Timeouts end at the deadline,
  // even when a later cron tick or summon discovers the expiry.
  const remaining = `COALESCE((
    SELECT MAX(0, MAX(ended_at) + ? - unixepoch()) FROM (
      SELECT expires_at AS ended_at FROM inquest_rounds WHERE status='expired'
      UNION ALL
      SELECT created_at FROM inquest_answers WHERE correct=1
    )
  ), 0)`;
  const cooldownSeconds = INQUEST.cooldownMinutes * 60;

  // D1 commits the whole batch or rolls it back. Only this request's new round
  // can capture witnesses or debit wallets, even if several callers arrive together.
  const results = await db.batch([
    sql("UPDATE inquest_rounds SET status = 'expired' WHERE status = 'active' AND expires_at <= unixepoch()"),
    sql(`DELETE FROM inquest_summons WHERE pledged_at < unixepoch() - ?
        OR fee <> ? OR NOT EXISTS (
          SELECT 1 FROM players WHERE players.username = inquest_summons.username AND gold >= ?
        )`, INQUEST.summonWindowMinutes * 60, fee, fee),
    // A smaller quorum starts a fresh petition if the old one already meets it.
    sql("DELETE FROM inquest_summons WHERE (SELECT count(*) FROM inquest_summons) >= ?", required),
    sql(`INSERT INTO inquest_summons (username, pledged_at, fee)
        SELECT username, unixepoch(), ? FROM players WHERE username = ? AND gold >= ?
        AND NOT EXISTS (SELECT 1 FROM inquest_rounds WHERE status = 'active')
        AND ${remaining}=0
        AND EXISTS (SELECT 1 FROM inquest_mysteries WHERE used=0)
        ON CONFLICT(username) DO NOTHING`, fee, username, fee, cooldownSeconds),
    sql(`INSERT INTO inquest_rounds (id, mystery_key, started_at, expires_at, fee)
        SELECT ?, mystery_key, unixepoch(), unixepoch() + ?, ? FROM inquest_mysteries
        WHERE used=0 AND (SELECT count(*) FROM inquest_summons) = ?
        AND ${remaining}=0
        ORDER BY mystery_key LIMIT 1`, id, INQUEST.roundMinutes * 60, fee, required, cooldownSeconds),
    sql(`UPDATE inquest_mysteries SET used=1 WHERE mystery_key=(
      SELECT mystery_key FROM inquest_rounds WHERE id=?
    )`, id),
    sql(`INSERT INTO inquest_summoners (round_id, username)
        SELECT ?, username FROM inquest_summons WHERE EXISTS (SELECT 1 FROM inquest_rounds WHERE id = ?)`, id, id),
    sql(`UPDATE players SET gold = gold - ?, updated_at = CURRENT_TIMESTAMP
        WHERE ? > 0 AND username IN (SELECT username FROM inquest_summoners WHERE round_id = ?)`, fee, fee, id),
    sql(`INSERT INTO transactions (username, amount, reason)
        SELECT username, -?, 'inquest_summon' FROM inquest_summoners WHERE round_id = ? AND ? > 0`, fee, id, fee),
    sql("DELETE FROM inquest_summons WHERE EXISTS (SELECT 1 FROM inquest_rounds WHERE id = ?)", id),
    sql(`SELECT r.id, m.opening_line FROM inquest_rounds r JOIN inquest_mysteries m USING (mystery_key)
        WHERE r.status = 'active'`),
    sql(`SELECT (SELECT count(*) FROM inquest_summons) AS pledges,
        EXISTS (SELECT 1 FROM inquest_summons WHERE username = ?) AS joined,
        EXISTS (SELECT 1 FROM inquest_mysteries WHERE used=0) AS stocked,
        ${remaining} AS wait_seconds`, username, cooldownSeconds),
  ]);

  const [active, progress] = results.slice(-2).map(result => result.results[0]);
  if (active?.id === id) return { opened: true, message: active.opening_line };
  if (active) return { message: "Court is already in session. The witness is on the stand." };
  if (progress.wait_seconds > 0) {
    const minutes = Math.ceil(progress.wait_seconds / 60);
    return { message: `The witness is on recess. Court reconvenes in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` };
  }
  if (!progress.stocked) return { message: "The clerk has no unused mysteries. Court is adjourned." };
  if (!progress.joined) return { message: `You need a Gobbo Games wallet with at least ${fee}g to summon the witness.` };
  return { message: `Your signature is on the summons. ${progress.pledges}/${required} signed within ${INQUEST.summonWindowMinutes} min. Witness fee on opening: ${fee}g each.` };
}

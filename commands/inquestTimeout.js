import { announceInquest, boundedLine } from "../helpers/inquestAnnouncement.js";
import { INQUEST } from "./inquestConfig.js";
import { sendTwitchChatMessage } from "../helpers/twitchChat.js";
import { createGobboAudio } from "../helpers/gobboAudio.js";
import { queueGobboSound } from "../helpers/gobboSoundQueue.js";

export async function processInquestTimeout(env) {
  if (!INQUEST.enabled || !/^\d+$/.test(String(env.INQUEST_SUMMON_FEE ?? INQUEST.summonFee))) return;
  const db = env.DB;
  const claim = crypto.randomUUID();
  const [, reservation] = await db.batch([
    db.prepare("UPDATE inquest_rounds SET status='expired' WHERE status='active' AND expires_at<=unixepoch()"),
    db.prepare(`UPDATE inquest_timeouts SET claim=?, retry_at=unixepoch()+120 WHERE round_id=(
      SELECT t.round_id FROM inquest_timeouts t JOIN inquest_rounds r ON r.id=t.round_id
      WHERE t.sent=0 AND t.retry_at<=unixepoch() AND r.expires_at>=unixepoch()-600
      AND NOT EXISTS (SELECT 1 FROM inquest_rounds newer WHERE newer.started_at>=r.expires_at AND newer.id<>r.id)
      ORDER BY r.expires_at LIMIT 1
    ) RETURNING round_id`).bind(claim),
  ]);
  const pending = reservation.results[0];
  if (!pending) return;
  const record = await db.prepare(`SELECT m.answer, r.fee * (SELECT count(*) FROM inquest_summoners WHERE round_id=r.id) AS prize FROM inquest_rounds r
    JOIN inquest_mysteries m USING(mystery_key) WHERE r.id=?`).bind(pending.round_id).first();
  const ending = record.prize ? ` The ${record.prize}g stays with the witness.` : "";
  const line = boundedLine("Time’s up, gobbos. The name in my sealed testimony? ", record.answer, ". Court adjourned." + ending);
  if (!await announceInquest(env, line) && !await sendTwitchChatMessage(env, line)) return;
  await db.prepare("UPDATE inquest_timeouts SET sent=1 WHERE round_id=? AND claim=?")
    .bind(pending.round_id, claim).run();
  if (env.INQUEST_WORKER_ORIGIN) {
    const audio = await createGobboAudio(env, new URL(env.INQUEST_WORKER_ORIGIN).origin, line);
    if (audio) await queueGobboSound(env, audio.audioUrl, audio.key);
  }
}

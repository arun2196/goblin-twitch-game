import { boundedLine } from "./inquestDialogue.js";
import { INQUEST } from "./inquestConfig.js";
function normalize(text) {
  return text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// Permit one missing, extra, substituted or transposed letter in longer words.
function sameWord(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  if (a.length !== b.length) {
    const [short, long] = a.length < b.length ? [a,b] : [b,a];
    return short.slice(i) === long.slice(i+1);
  }
  return a.slice(i+1) === b.slice(i+1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2));
}

function ruling(entry, titles) {
  const words = entry.split(" ");
  for (const title of titles) {
    const parts = normalize(title).split(" ");
    if (parts.length === words.length && parts.every((word,i) => sameWord(word,words[i]))) return "win";
  }
  if (words.length === 1 && titles.some(t => normalize(t).split(" ").includes(entry))) return "clarify";
  return "miss";
}

export async function submitAnswer(env, username, input) {
  const entry = normalize(input).replace(/^(?:i think (?:it is |its )?|is it |it is |its )/, "").trim();
  if (!entry || input.length > 220) return { message: "Give the clerk one name or title, up to 220 characters." };
  const limit = Number(env.INQUEST_ANSWER_LIMIT ?? INQUEST.answersPerViewer);
  if (!Number.isSafeInteger(limit) || limit < 1) return { message: "The clerk has closed the answer book." };
  const db = env.DB;
  const round = await db.prepare(`SELECT r.id,r.fee * (SELECT count(*) FROM inquest_summoners WHERE round_id=r.id) AS prize,m.answer,m.aliases_json FROM inquest_rounds r
    JOIN inquest_mysteries m USING(mystery_key) WHERE status='active' AND expires_at>unixepoch()`).first();
  if (!round) return { message: "Court is out of session. Use !summon to call the next witness." };
  const verdict = ruling(entry, [round.answer, ...JSON.parse(round.aliases_json)]);
  if (verdict === "clarify") return { message: "A little more for the record, please. Give the full name or title." };
  const receipt = crypto.randomUUID();
  const entryStatement = db.prepare(`INSERT INTO inquest_answers(round_id,username,entry,correct,receipt)
    SELECT id,?,?,?,? FROM inquest_rounds WHERE id=? AND status='active' AND expires_at>unixepoch()
    AND (SELECT count(*) FROM inquest_answers WHERE round_id=? AND username=?) < ?
    AND NOT EXISTS (SELECT 1 FROM inquest_answers WHERE round_id=? AND username=? AND entry=?)`)
    .bind(username, entry, Number(verdict === "win"), receipt, round.id, round.id, username, limit, round.id, username, entry);
  const statements = [entryStatement];
  if (verdict === "win") {
    const won = "EXISTS (SELECT 1 FROM inquest_answers WHERE receipt=? AND correct=1)";
    const pot = round.prize;
    statements.push(
      db.prepare(`UPDATE inquest_rounds SET status='solved' WHERE id=? AND ${won}`).bind(round.id, receipt),
      db.prepare("INSERT OR IGNORE INTO players(username,display_name) VALUES (?,?)").bind(username, username),
      db.prepare(`UPDATE players SET gold=gold+?, total_gold_earned=total_gold_earned+?, updated_at=CURRENT_TIMESTAMP
        WHERE username=? AND ${won}`).bind(pot, pot, username, receipt),
      db.prepare(`INSERT INTO transactions(username,amount,reason) SELECT ?,?,'inquest_win'
        WHERE ?>0 AND ${won}`).bind(username, pot, pot, receipt)
    );
  }
  if (verdict === "miss") {
    statements.push(db.prepare("SELECT count(*) AS used FROM inquest_answers WHERE round_id=? AND username=?")
      .bind(round.id, username));
  }
  const [write, usage] = await db.batch(statements);
  if (!write.meta.changes) {
    const state = await db.prepare(`SELECT status, expires_at<=unixepoch() AS expired,
      EXISTS(SELECT 1 FROM inquest_answers WHERE round_id=? AND username=? AND entry=?) AS repeated
      FROM inquest_rounds WHERE id=?`).bind(round.id,username,entry,round.id).first();
    if (!state || state.expired || state.status !== "active") return { message: "The clerk has closed this case." };
    return { message: state.repeated ? "That answer is already in the record." : "You have used your answers for this inquest." };
  }
  if (verdict === "miss") {
    const left = limit - usage.results[0].used;
    return { message: left === 0 ? "The witness shakes his head. That was your last answer this round."
      : `The witness shakes his head. You have ${left} more ${left === 1 ? "answer" : "answers"} this round.` };
  }
  const prize = round.prize;
  const ending = prize ? ` @${username} takes the ${prize}g purse. Court adjourned!` : ` @${username} cracked the case. Court adjourned!`;
  return { message: boundedLine("Case closed! The witness names ", round.answer, "." + ending), won: true, speak: true };
}

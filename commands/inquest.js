import { cleanUsername } from "../helpers/players.js";
import { createGobboAudio } from "../helpers/gobboAudio.js";
import { queueGobboSound } from "../helpers/gobboSoundQueue.js";
import { summonWitness } from "./inquestSummon.js";

import { askWitness } from "./inquestGuess.js";

function reply(message) {
  return new Response(message, { headers: { "Cache-Control": "no-store" } });
}

export async function handleInquest(env, url, request, ctx) {
  if (url.pathname === "/answer") {
    return reply("The clerk is still preparing the answer book.");
  }

  // Explicit opt-in allows local rehearsals while round settlement is in development.
  const feeText = String(env.INQUEST_SUMMON_FEE ?? "");
  const fee = Number(feeText);
  if (!/^\d+$/.test(feeText) || !Number.isSafeInteger(fee) || !Number.isSafeInteger(3 * fee)) {
    return reply("The Gobbo Inquest is out of session.");
  }

  const username = cleanUsername(url.searchParams.get("user") || url.searchParams.get("username"));
  if (!username) return reply("The court needs a viewer name.");

  const result = url.pathname === "/guess"
    ? await askWitness(env, username, (url.searchParams.get("argument") || url.searchParams.get("question") || url.searchParams.get("text") || "").trim())
    : await summonWitness(env.DB, username, fee);
  if ((result.opened || result.speak) && ctx) {
    ctx.waitUntil(createGobboAudio(env, url.origin, result.message)
      .then(audio => audio && queueGobboSound(env, audio.audioUrl, audio.key))
      .catch(error => console.error("Inquest voice:", error.message)));
  }
  return reply(result.message);
}

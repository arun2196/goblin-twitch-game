import { INQUEST } from "./inquestConfig.js";
import { cleanUsername } from "../helpers/players.js";
import { createGobboAudio } from "../helpers/gobboAudio.js";
import { queueGobboSound } from "../helpers/gobboSoundQueue.js";
import { summonWitness } from "./inquestSummon.js";

import { submitAnswer } from "./inquestAnswer.js";
import { askWitness } from "./inquestGuess.js";

function reply(message) {
  return new Response(message, { headers: { "Cache-Control": "no-store" } });
}

export async function handleInquest(env, url, request, ctx) {
  const feeText = String(env.INQUEST_SUMMON_FEE ?? INQUEST.summonFee);
  const fee = Number(feeText);
  if (!INQUEST.enabled || !/^\d+$/.test(feeText) || !Number.isSafeInteger(fee) || !Number.isSafeInteger(INQUEST.requiredSummoners * fee)) {
    return reply("The Gobbo Inquest is out of session.");
  }

  const username = cleanUsername(url.searchParams.get("user") || url.searchParams.get("username"));
  if (!username) return reply("The court needs a viewer name.");

  const params = url.searchParams;
  let result;
  if (url.pathname === "/answer") {
    result = await submitAnswer(env, username, params.get("argument") || params.get("answer") || params.get("text") || "");
  } else if (url.pathname === "/guess") {
    result = await askWitness(env, username, (params.get("argument") || params.get("question") || params.get("text") || "").trim());
  } else {
    result = await summonWitness(env.DB, username, fee);
  }
  if ((result.opened || result.speak) && ctx) {
    ctx.waitUntil(createGobboAudio(env, url.origin, result.message)
      .then(audio => audio && queueGobboSound(env, audio.audioUrl, audio.key))
      .catch(error => console.error("Inquest voice:", error.message)));
  }
  return reply(result.message);
}

import { sendTwitchAnnouncement } from "./twitchChat.js";

export async function announceInquest(env, line) {
  try {
    return await sendTwitchAnnouncement(env, line);
  } catch (error) {
    console.error("Inquest announcement:", error.message);
    return false;
  }
}

// Keep even a custom long clue inside the StreamElements fallback byte budget.
export function boundedLine(prefix, text, suffix) {
  const encoder = new TextEncoder();
  if (encoder.encode(prefix + text + suffix).length <= 400) return prefix + text + suffix;
  let bytes = encoder.encode(prefix + "…" + suffix).length;
  let excerpt = "";
  for (const char of text) {
    bytes += encoder.encode(char).length;
    if (bytes > 400) break;
    excerpt += char;
  }
  return prefix + excerpt.trimEnd() + "…" + suffix;
}

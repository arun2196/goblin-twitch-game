import { sendTwitchAnnouncement } from "../helpers/twitchChat.js";

const common = {
  YES: "Aye. That much I’ll swear to.",
  NO: "No, you can cross that off.",
  PASS: "I didn’t see enough to swear to that.",
  SUBJECTIVE: "You want my opinion under oath? That costs extra.",
};

const testimony = {
  "freddie-mercury": {
    BAND: "He had bandmates. From my seat, it sounded like the whole stadium had joined on backing vocals.",
    PIANO: "I remember a piano. I remember him making it very hard to hear the fellow next to me.",
    ALIVE: "He’s gone. Heard him on the radio this morning, though. For half a second I forgot.",
    MAN: "He was a man.",
    BUILD: "I was in the cheap seats, counsel. Ask me something I could’ve seen from there.",
  },
  "isaac-clarke": {
    JOB: "An engineer. I saw the work order. If they wanted a soldier, they filled out the wrong form.",
    TOOLS: "He carried tools. I asked to borrow one, saw what he’d done with it, and bought my own.",
    SETTING: "We were aboard a ship. I’d have walked home if there’d been anywhere to walk.",
  },
  "jurassic-park": {
    ISLAND: "It was an island. I spent the second half of the tour looking for a boat.",
    ANIMALS: "The animals were supposed to be extinct. I’d have appreciated a second opinion before we went in.",
    MEDIUM: "I saw it at the cinema. Nearly wore my popcorn.",
  },
  "one-ring": {
    WEAR: "Small enough to wear on one finger. The exhibit fits in an envelope.",
    INFLUENCE: "I asked to hold it. Its owner suddenly remembered an appointment elsewhere.",
    WORLD: "Middle-earth, yes. I kept the travel receipts.",
  },
  "we-will-rock-you": {
    RHYTHM: "The crowd played the rhythm. I put my ale down so I could join in.",
    GUITAR: "There’s a guitar. Give it a minute to make its entrance.",
    VOCALS: "There’s singing. My row had enthusiasm where the tune ought to have been.",
  },
};

export function witnessLines(key) {
  return { ...common, ...testimony[key] };
}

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

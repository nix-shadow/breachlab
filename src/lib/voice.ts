export type VoiceCommand =
  | "report_phish"
  | "mark_safe"
  | "toggle_headers"
  | "next_scenario"
  | "narrate"
  | "stop";

const PREFERRED_VOICE_PATTERNS = [
  /natural/i,
  /neural/i,
  /aria online/i,
  /jenny online/i,
  /guy online/i,
  /sonia online/i,
  /libby online/i,
  /google us english/i,
  /google uk english female/i,
  /google uk english male/i,
  /samantha/i,
  /ava/i,
  /allison/i,
  /daniel/i,
  /karen/i,
  /moira/i,
  /enhanced/i,
  /premium/i,
];

export function scoreVoice(v: SpeechSynthesisVoice): number {
  let score = 0;
  if (v.lang.toLowerCase().startsWith("en-us")) score += 20;
  else if (v.lang.toLowerCase().startsWith("en-gb")) score += 18;
  else if (v.lang.toLowerCase().startsWith("en")) score += 12;
  else return -1;

  for (let i = 0; i < PREFERRED_VOICE_PATTERNS.length; i++) {
    if (PREFERRED_VOICE_PATTERNS[i].test(v.name)) {
      score += 50 - i;
    }
  }
  if (!v.localService) score += 5; // Cloud/online voices are usually smoother
  return score;
}

export function sortEnglishVoices(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice[] {
  return [...voices]
    .filter((v) => v.lang.toLowerCase().startsWith("en"))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const sorted = sortEnglishVoices(voices);
  return sorted[0] ?? voices[0] ?? null;
}

export function matchVoiceCommand(transcript: string): VoiceCommand | null {
  const t = transcript.toLowerCase().trim();
  if (!t) return null;

  if (
    t.includes("report phish") ||
    t.includes("report it") ||
    t.includes("phishing") ||
    t.includes("this is a scam") ||
    t.includes("mark phish") ||
    t.includes("scam") ||
    t.includes("fake")
  ) {
    return "report_phish";
  }
  if (
    t.includes("mark safe") ||
    t.includes("looks safe") ||
    t.includes("legitimate") ||
    t.includes("not a phish") ||
    t === "safe"
  ) {
    return "mark_safe";
  }
  if (
    t.includes("header") ||
    t.includes("spf") ||
    t.includes("dkim") ||
    t.includes("dmarc") ||
    t.includes("inspect")
  ) {
    return "toggle_headers";
  }
  if (
    t.includes("next scenario") ||
    t.includes("next one") ||
    t.includes("skip") ||
    t === "next"
  ) {
    return "next_scenario";
  }
  if (
    t.includes("stop") ||
    t.includes("quiet") ||
    t.includes("shut up") ||
    t.includes("mute") ||
    t.includes("pause")
  ) {
    return "stop";
  }
  if (
    t.includes("read") ||
    t.includes("narrate") ||
    t.includes("speak") ||
    t.includes("listen")
  ) {
    return "narrate";
  }
  return null;
}

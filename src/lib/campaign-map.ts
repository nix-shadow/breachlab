import { KILL_CHAINS } from "./killchains";
import { buildPhases } from "./phases";

/**
 * Maps a campaign / scenario (by name, scenario title, channel) to the Attack
 * Lab kill-chain + phase a traced learner should land on: the chain's first
 * victim-choice gate, i.e. the exact decision point the lure was built around.
 */

export interface LabTarget {
  chainId: string;
  chainTitle: string;
  phase: number;
  phaseLabel: string;
}

const KEYWORD_RULES: { keywords: string[]; chainId: string }[] = [
  { keywords: ["oauth", "consent", "tenantguard", "graph api"], chainId: "kc-oauth-consent" },
  { keywords: ["aitm", "proxy", "evilginx", "session cookie", "reverse-proxy"], chainId: "kc-aitm-proxy" },
  { keywords: ["mfa", "push", "otp", "authenticator", "fatigue"], chainId: "kc-mfa-fatigue" },
  { keywords: ["macro", "ransom", "docm", "xlsm", "invoice", "bonus"], chainId: "kc-macro-ransomware" },
  { keywords: ["usb", "badusb", "rubber ducky", "drive"], chainId: "kc-usb-drop" },
  { keywords: ["wifi", "wi-fi", "evil-twin", "evil twin", "hotspot", "captive"], chainId: "kc-evil-twin" },
  { keywords: ["arp", "mitm", "sniff", "spoof"], chainId: "kc-arp-mitm" },
  { keywords: ["sql", "injection", "sqli"], chainId: "kc-sqli" },
  { keywords: ["xss", "script", "cookie theft"], chainId: "kc-stored-xss" },
  { keywords: ["kids", "game-coin", "game coin", "robux", "coins"], chainId: "kc-kids-coins" },
  { keywords: ["nitro", "shortlink", "short-link", "bit.ly", "giveaway", "quishing", "qr"], chainId: "kc-basic-giveaway" },
  { keywords: ["phish", "smtp", "email", "mail", "bec"], chainId: "kc-smtp-phish" },
];

const CHANNEL_FALLBACK: Record<string, string> = {
  usb: "kc-usb-drop",
  qr: "kc-basic-giveaway",
  email: "kc-smtp-phish",
  webhook: "kc-smtp-phish",
};

export function firstGatePhase(chainId: string): number {
  const chain = KILL_CHAINS.find((c) => c.id === chainId) ?? KILL_CHAINS[0];
  const { meta } = buildPhases(chain);
  const idx = meta.findIndex((m) => m.victimChoices && m.victimChoices.length > 0);
  return idx >= 0 ? idx : 0;
}

export function labTargetFor(input: {
  name?: string | null;
  scenarioTitle?: string | null;
  channel?: string | null;
}): LabTarget {
  const haystack = `${input.name ?? ""} ${input.scenarioTitle ?? ""}`.toLowerCase();
  let chainId = CHANNEL_FALLBACK[(input.channel ?? "").toLowerCase()] ?? "kc-smtp-phish";
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((k) => haystack.includes(k))) {
      chainId = rule.chainId;
      break;
    }
  }
  const chain = KILL_CHAINS.find((c) => c.id === chainId) ?? KILL_CHAINS[0];
  const phase = firstGatePhase(chain.id);
  const { steps } = buildPhases(chain);
  return {
    chainId: chain.id,
    chainTitle: chain.shortTitle,
    phase,
    phaseLabel: steps[phase]?.title ?? chain.title,
  };
}

export function labUrlFor(input: {
  name?: string | null;
  scenarioTitle?: string | null;
  channel?: string | null;
  autoplay?: boolean;
}): string {
  const t = labTargetFor(input);
  const autoplay = input.autoplay === false ? "" : "&autoplay=1";
  return `/lab?chain=${encodeURIComponent(t.chainId)}&phase=${t.phase}${autoplay}&view=architecture`;
}

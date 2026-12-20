export type DifficultyTier =
  | "newbie"
  | "basic"
  | "intermediate"
  | "advanced"
  | "insane";

export type EducationLevel =
  | "grades-1-5"
  | "grades-6-10"
  | "grades-11-12"
  | "bachelors"
  | "masters";

export interface LevelDefinition {
  tier: DifficultyTier;
  educationLevel: EducationLevel;
  label: string;
  shortLabel: string;
  gradeLabel: string;
  subtitle: string;
  description: string;
  frameworkRef: string;
  badgeClass: string;
  borderClass: string;
  accentTextClass: string;
  dotClass: string;
  xpPerCorrect: number;
}

export const LEVELS: LevelDefinition[] = [
  {
    tier: "newbie",
    educationLevel: "grades-1-5",
    label: "Newbie",
    shortLabel: "Newbie",
    gradeLabel: "Class 1–5",
    subtitle: "Digital Safety Basics",
    description:
      "Friendly online safety habits: keeping secrets private, spotting fake game-coin offers, and asking a trusted adult.",
    frameworkRef: "Google Be Internet Awesome • CISA K–5",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    borderClass: "border-sky-500/40 hover:border-sky-400",
    accentTextClass: "text-sky-300",
    dotClass: "bg-sky-400",
    xpPerCorrect: 50,
  },
  {
    tier: "basic",
    educationLevel: "grades-6-10",
    label: "Basic / Easy",
    shortLabel: "Basic",
    gradeLabel: "Class 6–10",
    subtitle: "Active Defense & Social",
    description:
      "Spotting gaming & social media DM scams, fake giveaways, weak passwords, and suspicious short links.",
    frameworkRef: "CYBER.org Middle School • Safety Literacy",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    borderClass: "border-emerald-500/40 hover:border-emerald-400",
    accentTextClass: "text-emerald-300",
    dotClass: "bg-emerald-400",
    xpPerCorrect: 100,
  },
  {
    tier: "intermediate",
    educationLevel: "grades-11-12",
    label: "Intermediate / Medium",
    shortLabel: "Intermediate",
    gradeLabel: "Class 11–12",
    subtitle: "Pre-Professional Security",
    description:
      "Spoofed sender domains, macro attachments, QR-code quishing, SMS/chat MFA pretexts, and urgency traps.",
    frameworkRef: "CYBER.org High School • Pre-Workforce",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    borderClass: "border-amber-500/40 hover:border-amber-400",
    accentTextClass: "text-amber-300",
    dotClass: "bg-amber-400",
    xpPerCorrect: 175,
  },
  {
    tier: "advanced",
    educationLevel: "bachelors",
    label: "Advanced / Hard",
    shortLabel: "Advanced",
    gradeLabel: "Bachelor's Level",
    subtitle: "Enterprise Forensics & BEC",
    description:
      "SPF/DKIM/DMARC alignment analysis, executive BEC impersonation, IDN homoglyphs, and passkey defense.",
    frameworkRef: "NIST CSF • University / Corporate",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    borderClass: "border-orange-500/40 hover:border-orange-400",
    accentTextClass: "text-orange-300",
    dotClass: "bg-orange-400",
    xpPerCorrect: 250,
  },
  {
    tier: "insane",
    educationLevel: "masters",
    label: "Insane / Expert",
    shortLabel: "Insane",
    gradeLabel: "Master's Level",
    subtitle: "Red-Team & Multi-Stage",
    description:
      "OAuth illicit consent grants, AiTM proxy phishing, valid-TLS lookalikes, and supply-chain CI/CD compromises.",
    frameworkRef: "NICE Framework • Red-Team Research",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    borderClass: "border-rose-500/40 hover:border-rose-400",
    accentTextClass: "text-rose-300",
    dotClass: "bg-rose-400",
    xpPerCorrect: 400,
  },
];

export const LEVEL_BY_TIER: Record<DifficultyTier, LevelDefinition> =
  Object.fromEntries(LEVELS.map((l) => [l.tier, l])) as Record<
    DifficultyTier,
    LevelDefinition
  >;

export function getLevelMeta(tier?: string | null): LevelDefinition {
  if (tier && tier in LEVEL_BY_TIER) {
    return LEVEL_BY_TIER[tier as DifficultyTier];
  }
  return LEVEL_BY_TIER.intermediate;
}

export function mapLegacyDifficultyToTier(diff: string): DifficultyTier {
  switch (diff) {
    case "easy":
    case "beginner":
      return "basic";
    case "hard":
    case "advanced":
      return "advanced";
    default:
      return "intermediate";
  }
}

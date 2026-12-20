import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { scenarios, simulationEvents } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession, getOrCreateGuestId } from "@/lib/auth";
import { eq } from "drizzle-orm";

const labEventSchema = z.object({
  chainId: z.string().min(2).max(80),
  chainTitle: z.string().min(2).max(120),
  tier: z.enum(["newbie", "basic", "intermediate", "advanced", "insane"]),
  outcome: z.enum(["blocked", "breached", "choice_safe", "choice_risky"]),
  defenseName: z.string().max(120).optional(),
  // Phase B: victim-choice events carry which gate + choice was made.
  phaseId: z.string().max(120).optional(),
  phaseTitle: z.string().max(200).optional(),
  choiceLabel: z.string().max(200).optional(),
});

/**
 * Persists /lab Defense Wave outcomes into simulation_events so players'
 * Cyber Range XP & accuracy appear on the live classroom leaderboard.
 */
export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => null);
  const parsed = labEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lab event" }, { status: 400 });
  }

  const session = await getSession();
  const guestSessionId = session ? null : await getOrCreateGuestId();

  // Ensure a stable backing scenario record exists for foreign-key integrity
  const scenarioId = `lab_${parsed.data.chainId.replace(/[^a-z0-9_-]/gi, "_")}`;
  const [existing] = await db
    .select({ id: scenarios.id })
    .from(scenarios)
    .where(eq(scenarios.id, scenarioId));

  if (!existing) {
    const educationLevel =
      parsed.data.tier === "newbie"
        ? "grades-1-5"
        : parsed.data.tier === "basic"
          ? "grades-6-10"
          : parsed.data.tier === "intermediate"
            ? "grades-11-12"
            : parsed.data.tier === "advanced"
              ? "bachelors"
              : "masters";

    const difficulty =
      parsed.data.tier === "newbie" || parsed.data.tier === "basic"
        ? "easy"
        : parsed.data.tier === "intermediate"
          ? "medium"
          : "hard";

    await db
      .insert(scenarios)
      .values({
        id: scenarioId,
        slug: `lab-${parsed.data.chainId.toLowerCase()}`,
        title: `[Lab Wave] ${parsed.data.chainTitle}`,
        channel: "url",
        difficulty,
        difficultyTier: parsed.data.tier,
        educationLevel,
        category: "defense-wave",
        isPhish: true,
        payloadJson: JSON.stringify({
          displayUrl: "lab://cyber-range",
          actualUrl: `lab://${parsed.data.chainId}`,
          sslIssuer: "SentinelSim Range",
          pageTitle: parsed.data.chainTitle,
          hasCredentialForm: false,
          bodySummary: "Recorded from Attack Lab Defense Wave Mode.",
        }),
        redFlagsJson: "[]",
        createdAt: new Date(),
      })
      .onConflictDoNothing();
  }

  const isCorrect =
    parsed.data.outcome === "blocked" || parsed.data.outcome === "choice_safe";
  const isChoice =
    parsed.data.outcome === "choice_safe" || parsed.data.outcome === "choice_risky";

  await db.insert(simulationEvents).values({
    id: `evt_lab_${randomUUID().slice(0, 8)}`,
    userId: session?.userId ?? null,
    guestSessionId,
    scenarioId,
    action: isCorrect ? "reported_phish" : "clicked_link",
    isCorrect,
    metadataJson: JSON.stringify({
      source: isChoice ? "attack_lab_phase_choice" : "attack_lab_wave",
      chainId: parsed.data.chainId,
      outcome: parsed.data.outcome,
      defenseName: parsed.data.defenseName ?? null,
      phaseId: parsed.data.phaseId ?? null,
      phaseTitle: parsed.data.phaseTitle ?? null,
      choiceLabel: parsed.data.choiceLabel ?? null,
    }),
    createdAt: new Date(),
  });

  return NextResponse.json({ ok: true, isCorrect });
}

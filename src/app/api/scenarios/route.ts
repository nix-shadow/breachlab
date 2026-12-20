import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { scenarios, simulationEvents } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession, getGuestId } from "@/lib/auth";

export async function GET() {
  await ensureSeeded();
  const session = await getSession();
  const guestId = await getGuestId();

  const allScenarios = await db
    .select()
    .from(scenarios)
    .orderBy(desc(scenarios.createdAt));

  let userEvents: Array<{
    scenarioId: string;
    action: string;
    isCorrect: boolean | null;
  }> = [];

  if (session) {
    userEvents = await db
      .select({
        scenarioId: simulationEvents.scenarioId,
        action: simulationEvents.action,
        isCorrect: simulationEvents.isCorrect,
      })
      .from(simulationEvents)
      .where(eq(simulationEvents.userId, session.userId));
  } else if (guestId) {
    userEvents = await db
      .select({
        scenarioId: simulationEvents.scenarioId,
        action: simulationEvents.action,
        isCorrect: simulationEvents.isCorrect,
      })
      .from(simulationEvents)
      .where(eq(simulationEvents.guestSessionId, guestId));
  }

  const eventByScenario = new Map<
    string,
    { action: string; isCorrect: boolean | null }
  >();
  for (const ev of userEvents) {
    if (ev.action !== "viewed") {
      eventByScenario.set(ev.scenarioId, {
        action: ev.action,
        isCorrect: ev.isCorrect,
      });
    }
  }

  const formatted = allScenarios
    .filter((s) => s.category !== "defense-wave")
    .map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    channel: s.channel,
    difficulty: s.difficulty,
    difficultyTier: s.difficultyTier,
    educationLevel: s.educationLevel,
    category: s.category,
    isPhish: s.isPhish,
    payload: JSON.parse(s.payloadJson),
    redFlags: JSON.parse(s.redFlagsJson),
    userResult: eventByScenario.get(s.id) ?? null,
  }));

  return NextResponse.json({ scenarios: formatted });
}

const createScenarioSchema = z.object({
  title: z.string().min(3).max(120),
  channel: z.enum(["email", "chat", "url"]),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  difficultyTier: z
    .enum(["newbie", "basic", "intermediate", "advanced", "insane"])
    .default("intermediate"),
  educationLevel: z
    .enum(["grades-1-5", "grades-6-10", "grades-11-12", "bachelors", "masters"])
    .default("grades-11-12"),
  category: z.string().min(2).max(60),
  isPhish: z.boolean(),
  payload: z.record(z.string(), z.unknown()),
  redFlags: z
    .array(
      z.object({
        indicator: z.string().min(2),
        explanation: z.string().min(2),
        severity: z.enum(["high", "medium", "low"]),
      })
    )
    .default([]),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "instructor")) {
    return NextResponse.json(
      { error: "Instructor or Admin role required" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid scenario payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const id = `scn_${randomUUID().slice(0, 8)}`;
  const slug = `${parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${id.slice(-4)}`;

  await db.insert(scenarios).values({
    id,
    slug,
    title: parsed.data.title,
    channel: parsed.data.channel,
    difficulty: parsed.data.difficulty,
    difficultyTier: parsed.data.difficultyTier,
    educationLevel: parsed.data.educationLevel,
    category: parsed.data.category,
    isPhish: parsed.data.isPhish,
    payloadJson: JSON.stringify(parsed.data.payload),
    redFlagsJson: JSON.stringify(parsed.data.redFlags),
    createdBy: session.userId,
    createdAt: new Date(),
  });

  return NextResponse.json({ id, slug }, { status: 201 });
}

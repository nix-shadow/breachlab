import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { scenarios, simulationEvents } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession, getOrCreateGuestId } from "@/lib/auth";

const eventSchema = z.object({
  scenarioId: z.string().min(1),
  action: z.enum([
    "viewed",
    "reported_phish",
    "marked_safe",
    "clicked_link",
    "submitted_credentials",
  ]),
  responseTimeMs: z.number().int().nonnegative().optional(),
  metadata: z
    .object({
      fieldsTouched: z.array(z.string()).optional(),
      note: z.string().max(200).optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid simulation event" },
      { status: 400 }
    );
  }

  const [scenario] = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.id, parsed.data.scenarioId));

  if (!scenario) {
    return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
  }

  const session = await getSession();
  const guestSessionId = session ? null : await getOrCreateGuestId();

  let isCorrect: boolean | null = null;
  const { action } = parsed.data;
  if (action === "reported_phish") {
    isCorrect = scenario.isPhish === true;
  } else if (action === "marked_safe") {
    isCorrect = scenario.isPhish === false;
  } else if (action === "clicked_link" || action === "submitted_credentials") {
    isCorrect = scenario.isPhish ? false : true;
  }

  // Metadata-only credential safety: never accept or persist raw secret values
  const safeMetadata = parsed.data.metadata
    ? {
        fieldsTouched: parsed.data.metadata.fieldsTouched ?? [],
        note: parsed.data.metadata.note ?? null,
        metadataOnlyEnforced: true,
      }
    : null;

  await db.insert(simulationEvents).values({
    id: `evt_${randomUUID().slice(0, 10)}`,
    userId: session?.userId ?? null,
    guestSessionId,
    scenarioId: scenario.id,
    action,
    isCorrect,
    responseTimeMs: parsed.data.responseTimeMs ?? null,
    metadataJson: safeMetadata ? JSON.stringify(safeMetadata) : null,
    createdAt: new Date(),
  });

  return NextResponse.json({
    recorded: true,
    action,
    isCorrect,
    isPhish: scenario.isPhish,
    redFlags: JSON.parse(scenario.redFlagsJson),
  });
}

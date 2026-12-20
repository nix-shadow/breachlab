import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { randomBytes, randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, scenarios, trackingTokens } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession } from "@/lib/auth";

export async function GET() {
  await ensureSeeded();
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "instructor")) {
    return NextResponse.json(
      { error: "Instructor or Admin role required" },
      { status: 403 }
    );
  }

  const allCampaigns = await db
    .select()
    .from(campaigns)
    .orderBy(desc(campaigns.createdAt));

  const allTokens = await db.select().from(trackingTokens);
  const tokensByCampaign = new Map<string, typeof allTokens>();
  for (const t of allTokens) {
    const list = tokensByCampaign.get(t.campaignId) ?? [];
    list.push(t);
    tokensByCampaign.set(t.campaignId, list);
  }

  const allScenarios = await db.select().from(scenarios);
  const scnMap = new Map(allScenarios.map((s) => [s.id, s.title]));

  return NextResponse.json({
    campaigns: allCampaigns.map((c) => {
      const toks = tokensByCampaign.get(c.id) ?? [];
      return {
        ...c,
        scenarioTitle: c.scenarioId ? (scnMap.get(c.scenarioId) ?? null) : null,
        openedCount: toks.filter((t) => t.openedAt != null).length,
        submittedCount: toks.filter((t) => t.submittedAt != null).length,
        tokens: toks.map((t) => ({
          token: t.token,
          targetLabel: t.targetLabel,
          openedAt: t.openedAt,
          submittedAt: t.submittedAt,
        })),
      };
    }),
  });
}

const createCampaignSchema = z.object({
  name: z.string().min(3).max(120),
  channel: z.enum(["email", "webhook", "qr", "usb"]),
  scenarioId: z.string().optional(),
  mode: z.enum(["sandbox", "smtp", "webhook"]).default("sandbox"),
  targets: z.array(z.string().min(1).max(120)).min(1).max(50),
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
  const parsed = createCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid campaign payload" },
      { status: 400 }
    );
  }

  const now = new Date();
  const campaignId = `cmp_${randomUUID().slice(0, 8)}`;

  await db.insert(campaigns).values({
    id: campaignId,
    name: parsed.data.name,
    channel: parsed.data.channel,
    scenarioId: parsed.data.scenarioId || null,
    mode: parsed.data.mode,
    status: "active",
    targetCount: parsed.data.targets.length,
    createdBy: session.userId,
    createdAt: now,
  });

  const createdTokens = [];
  for (const label of parsed.data.targets) {
    const token = randomBytes(6).toString("hex");
    await db.insert(trackingTokens).values({
      token,
      campaignId,
      targetLabel: label.trim(),
      createdAt: now,
    });
    createdTokens.push({ token, targetLabel: label.trim() });
  }

  // Ensure valid scenario link if provided
  if (parsed.data.scenarioId) {
    const [exists] = await db
      .select({ id: scenarios.id })
      .from(scenarios)
      .where(eq(scenarios.id, parsed.data.scenarioId));
    if (!exists) {
      await db
        .update(campaigns)
        .set({ scenarioId: null })
        .where(eq(campaigns.id, campaignId));
    }
  }

  return NextResponse.json(
    { id: campaignId, tokens: createdTokens },
    { status: 201 }
  );
}

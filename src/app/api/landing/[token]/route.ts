import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { campaigns, trackingTokens } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  await ensureSeeded();
  const { token } = await context.params;

  const [tok] = await db
    .select()
    .from(trackingTokens)
    .where(eq(trackingTokens.token, token));

  if (!tok) {
    return NextResponse.json({ error: "Invalid token" }, { status: 404 });
  }

  if (!tok.openedAt) {
    await db
      .update(trackingTokens)
      .set({ openedAt: new Date() })
      .where(eq(trackingTokens.token, token));
  }

  const [cmp] = await db
    .select({ name: campaigns.name, channel: campaigns.channel })
    .from(campaigns)
    .where(eq(campaigns.id, tok.campaignId));

  return NextResponse.json({
    token: tok.token,
    campaignName: cmp?.name ?? "Security Awareness Simulation",
    channel: cmp?.channel ?? "email",
    targetLabel: tok.targetLabel,
    alreadySubmitted: Boolean(tok.submittedAt),
  });
}

const submitSchema = z.object({
  fieldsTouched: z.array(z.string()).default([]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  await ensureSeeded();
  const { token } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = submitSchema.safeParse(body);

  const [tok] = await db
    .select()
    .from(trackingTokens)
    .where(eq(trackingTokens.token, token));

  if (!tok) {
    return NextResponse.json({ error: "Invalid token" }, { status: 404 });
  }

  // Strictly metadata-only: never accept or persist any password/secret value
  await db
    .update(trackingTokens)
    .set({
      submittedAt: new Date(),
      metadataJson: JSON.stringify({
        fieldsTouched: parsed.success ? parsed.data.fieldsTouched : [],
        metadataOnlyEnforced: true,
      }),
    })
    .where(eq(trackingTokens.token, token));

  return NextResponse.json({ ok: true, metadataOnly: true });
}

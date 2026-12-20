import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { safetySettings } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession } from "@/lib/auth";

export async function GET() {
  await ensureSeeded();
  const [row] = await db
    .select()
    .from(safetySettings)
    .where(eq(safetySettings.id, "default"));

  return NextResponse.json({
    metadataOnlyCredentials: row?.metadataOnlyCredentials ?? true,
    allowCustomSmtp: row?.allowCustomSmtp ?? false,
    allowedDomains: row ? (JSON.parse(row.allowedDomainsJson) as string[]) : [],
    updatedAt: row?.updatedAt ?? null,
  });
}

const updateSchema = z.object({
  metadataOnlyCredentials: z.boolean(),
  allowCustomSmtp: z.boolean(),
  allowedDomains: z.array(z.string().min(2).max(120)).max(50),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Org Admin role required to update safety policies" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  }

  await db
    .update(safetySettings)
    .set({
      metadataOnlyCredentials: parsed.data.metadataOnlyCredentials,
      allowCustomSmtp: parsed.data.allowCustomSmtp,
      allowedDomainsJson: JSON.stringify(parsed.data.allowedDomains),
      updatedAt: new Date(),
    })
    .where(eq(safetySettings.id, "default"));

  return NextResponse.json({ ok: true });
}

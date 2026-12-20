import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { randomBytes, randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { hashPassword, setSessionCookie } from "@/lib/auth";

const usernameSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters")
    .max(32, "Username must be 32 characters or less")
    .regex(
      /^[a-zA-Z0-9._ -]+$/,
      "Use letters, numbers, spaces, dots, underscores, or hyphens"
    ),
  group: z.string().trim().max(40).optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => null);
  const parsed = usernameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid username" },
      { status: 400 }
    );
  }

  const displayName = parsed.data.username;
  const slug = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  const syntheticEmail = `lan_${slug || "player"}@lan.local`;
  const department = parsed.data.group || "LAN Classroom";

  let [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, syntheticEmail));

  if (!existing) {
    const id = `usr_lan_${randomUUID().slice(0, 8)}`;
    await db.insert(users).values({
      id,
      email: syntheticEmail,
      name: displayName,
      passwordHash: hashPassword(randomBytes(24).toString("hex")),
      role: "learner",
      department,
      createdAt: new Date(),
    });
    [existing] = await db.select().from(users).where(eq(users.id, id));
  }

  const payload = {
    userId: existing.id,
    email: existing.email,
    name: existing.name,
    role: existing.role,
    department: existing.department,
  };
  await setSessionCookie(payload);

  return NextResponse.json({ user: payload });
}

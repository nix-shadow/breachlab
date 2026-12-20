import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import {
  trainingPrograms,
  trainingModules,
  trainingProgress,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession, getGuestId, getOrCreateGuestId } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureSeeded();
  const { slug } = await context.params;
  const session = await getSession();
  const guestId = await getGuestId();

  const [program] = await db
    .select()
    .from(trainingPrograms)
    .where(eq(trainingPrograms.slug, slug));

  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  const modules = await db
    .select()
    .from(trainingModules)
    .where(eq(trainingModules.programId, program.id))
    .orderBy(asc(trainingModules.orderIndex));

  let progressRows: Array<{ moduleId: string; completed: boolean; score: number | null }> = [];
  if (session) {
    progressRows = await db
      .select({
        moduleId: trainingProgress.moduleId,
        completed: trainingProgress.completed,
        score: trainingProgress.score,
      })
      .from(trainingProgress)
      .where(
        and(
          eq(trainingProgress.programId, program.id),
          eq(trainingProgress.userId, session.userId)
        )
      );
  } else if (guestId) {
    progressRows = await db
      .select({
        moduleId: trainingProgress.moduleId,
        completed: trainingProgress.completed,
        score: trainingProgress.score,
      })
      .from(trainingProgress)
      .where(
        and(
          eq(trainingProgress.programId, program.id),
          eq(trainingProgress.guestSessionId, guestId)
        )
      );
  }

  const progressMap = new Map(progressRows.map((p) => [p.moduleId, p]));

  return NextResponse.json({
    program,
    modules: modules.map((m) => ({
      ...m,
      quiz: m.quizJson ? JSON.parse(m.quizJson) : null,
      completed: progressMap.get(m.id)?.completed ?? false,
      score: progressMap.get(m.id)?.score ?? null,
    })),
  });
}

const completeSchema = z.object({
  moduleId: z.string().min(1),
  score: z.number().int().min(0).max(100).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureSeeded();
  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const [program] = await db
    .select()
    .from(trainingPrograms)
    .where(eq(trainingPrograms.slug, slug));

  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  const session = await getSession();
  const guestSessionId = session ? null : await getOrCreateGuestId();

  await db.insert(trainingProgress).values({
    id: `prg_${randomUUID().slice(0, 10)}`,
    userId: session?.userId ?? null,
    guestSessionId,
    programId: program.id,
    moduleId: parsed.data.moduleId,
    completed: true,
    score: parsed.data.score ?? 100,
    completedAt: new Date(),
  });

  return NextResponse.json({ ok: true });
}

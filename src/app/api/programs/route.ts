import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import {
  trainingPrograms,
  trainingModules,
  trainingProgress,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession, getGuestId } from "@/lib/auth";

export async function GET() {
  await ensureSeeded();
  const session = await getSession();
  const guestId = await getGuestId();

  const programs = await db
    .select()
    .from(trainingPrograms)
    .orderBy(desc(trainingPrograms.createdAt));

  const modules = await db
    .select({
      id: trainingModules.id,
      programId: trainingModules.programId,
    })
    .from(trainingModules)
    .orderBy(asc(trainingModules.orderIndex));

  let progressRows: Array<{
    programId: string;
    moduleId: string;
    completed: boolean;
  }> = [];

  if (session) {
    progressRows = await db
      .select({
        programId: trainingProgress.programId,
        moduleId: trainingProgress.moduleId,
        completed: trainingProgress.completed,
      })
      .from(trainingProgress)
      .where(eq(trainingProgress.userId, session.userId));
  } else if (guestId) {
    progressRows = await db
      .select({
        programId: trainingProgress.programId,
        moduleId: trainingProgress.moduleId,
        completed: trainingProgress.completed,
      })
      .from(trainingProgress)
      .where(eq(trainingProgress.guestSessionId, guestId));
  }

  const moduleCounts = new Map<string, number>();
  for (const m of modules) {
    moduleCounts.set(m.programId, (moduleCounts.get(m.programId) ?? 0) + 1);
  }

  const completedByProgram = new Map<string, Set<string>>();
  for (const p of progressRows) {
    if (!p.completed) continue;
    const set = completedByProgram.get(p.programId) ?? new Set<string>();
    set.add(p.moduleId);
    completedByProgram.set(p.programId, set);
  }

  return NextResponse.json({
    programs: programs.map((prog) => ({
      ...prog,
      moduleCount: moduleCounts.get(prog.id) ?? 0,
      completedModules: completedByProgram.get(prog.id)?.size ?? 0,
    })),
  });
}

const createProgramSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(600),
  category: z.string().min(2).max(50),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  difficultyTier: z
    .enum(["newbie", "basic", "intermediate", "advanced", "insane"])
    .default("basic"),
  educationLevel: z
    .enum(["grades-1-5", "grades-6-10", "grades-11-12", "bachelors", "masters"])
    .default("grades-6-10"),
  estimatedMinutes: z.number().int().min(1).max(240).default(15),
  lessonTitle: z.string().min(3).max(120).optional(),
  lessonMarkdown: z.string().optional(),
  quizQuestion: z
    .object({
      prompt: z.string().min(5),
      options: z.array(z.string().min(1)).min(2),
      correctIndex: z.number().int().min(0),
      explanation: z.string().min(3),
    })
    .optional(),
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
  const parsed = createProgramSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid program payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const now = new Date();
  const programId = `prg_${randomUUID().slice(0, 8)}`;
  const slug = `${parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${programId.slice(-4)}`;

  await db.insert(trainingPrograms).values({
    id: programId,
    slug,
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    difficulty: parsed.data.difficulty,
    difficultyTier: parsed.data.difficultyTier,
    educationLevel: parsed.data.educationLevel,
    estimatedMinutes: parsed.data.estimatedMinutes,
    isPublished: true,
    createdBy: session.userId,
    createdAt: now,
  });

  if (parsed.data.lessonMarkdown) {
    await db.insert(trainingModules).values({
      id: `mod_${randomUUID().slice(0, 8)}`,
      programId,
      orderIndex: 1,
      title: parsed.data.lessonTitle || "Core Lesson",
      type: "lesson",
      contentMarkdown: parsed.data.lessonMarkdown,
      createdAt: now,
    });
  }

  if (parsed.data.quizQuestion) {
    await db.insert(trainingModules).values({
      id: `mod_${randomUUID().slice(0, 8)}`,
      programId,
      orderIndex: 2,
      title: "Knowledge Check",
      type: "quiz",
      contentMarkdown: "Verify your understanding of this module.",
      quizJson: JSON.stringify([
        { id: "q1", ...parsed.data.quizQuestion },
      ]),
      createdAt: now,
    });
  }

  return NextResponse.json({ id: programId, slug }, { status: 201 });
}

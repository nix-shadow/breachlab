import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  scenarios,
  simulationEvents,
  trainingProgress,
  users,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getSession, getGuestId } from "@/lib/auth";
import { getLevelMeta } from "@/lib/levels";

export async function GET() {
  await ensureSeeded();
  const session = await getSession();
  const guestId = await getGuestId();
  const isOrgWide =
    session?.role === "admin" || session?.role === "instructor";

  const allScenarios = await db.select().from(scenarios);
  const scenarioMap = new Map(allScenarios.map((s) => [s.id, s]));

  let events = await db
    .select({
      id: simulationEvents.id,
      userId: simulationEvents.userId,
      guestSessionId: simulationEvents.guestSessionId,
      scenarioId: simulationEvents.scenarioId,
      action: simulationEvents.action,
      isCorrect: simulationEvents.isCorrect,
      responseTimeMs: simulationEvents.responseTimeMs,
      createdAt: simulationEvents.createdAt,
    })
    .from(simulationEvents)
    .orderBy(desc(simulationEvents.createdAt));

  if (!isOrgWide) {
    if (session) {
      events = events.filter((e) => e.userId === session.userId);
    } else if (guestId) {
      events = events.filter((e) => e.guestSessionId === guestId);
    } else {
      events = [];
    }
  }

  const actionable = events.filter((e) => e.action !== "viewed");
  const totalActions = actionable.length;
  const correctActions = actionable.filter((e) => e.isCorrect === true).length;
  const reportedCount = actionable.filter(
    (e) => e.action === "reported_phish"
  ).length;
  const clickedCount = actionable.filter(
    (e) => e.action === "clicked_link"
  ).length;
  const credSubmittedCount = actionable.filter(
    (e) => e.action === "submitted_credentials"
  ).length;

  const timedEvents = actionable.filter((e) => e.responseTimeMs != null);
  const avgResponseMs =
    timedEvents.length > 0
      ? Math.round(
          timedEvents.reduce((acc, e) => acc + (e.responseTimeMs ?? 0), 0) /
            timedEvents.length
        )
      : 0;

  // Channel & tier breakdown + XP calculation
  const channelStats: Record<
    string,
    { total: number; correct: number; clicked: number }
  > = {
    email: { total: 0, correct: 0, clicked: 0 },
    chat: { total: 0, correct: 0, clicked: 0 },
    url: { total: 0, correct: 0, clicked: 0 },
  };
  const tierStats: Record<string, { total: number; correct: number }> = {
    newbie: { total: 0, correct: 0 },
    basic: { total: 0, correct: 0 },
    intermediate: { total: 0, correct: 0 },
    advanced: { total: 0, correct: 0 },
    insane: { total: 0, correct: 0 },
  };
  let totalXp = 0;

  for (const ev of actionable) {
    const scn = scenarioMap.get(ev.scenarioId);
    if (!scn) continue;
    const bucket = channelStats[scn.channel] ?? {
      total: 0,
      correct: 0,
      clicked: 0,
    };
    bucket.total += 1;
    if (ev.isCorrect) {
      bucket.correct += 1;
      totalXp += getLevelMeta(scn.difficultyTier).xpPerCorrect;
    }
    if (
      ev.action === "clicked_link" ||
      ev.action === "submitted_credentials"
    ) {
      bucket.clicked += 1;
    }
    channelStats[scn.channel] = bucket;

    const tBucket = tierStats[scn.difficultyTier] ?? { total: 0, correct: 0 };
    tBucket.total += 1;
    if (ev.isCorrect) tBucket.correct += 1;
    tierStats[scn.difficultyTier] = tBucket;
  }

  const allProgress = isOrgWide
    ? await db.select().from(trainingProgress)
    : session
      ? await db
          .select()
          .from(trainingProgress)
          .where(eq(trainingProgress.userId, session.userId))
      : guestId
        ? await db
            .select()
            .from(trainingProgress)
            .where(eq(trainingProgress.guestSessionId, guestId))
        : [];

  // Personal scope still needs the session user's own record, otherwise recent
  // events fall back to the "Guest Sandbox" label for logged-in learners.
  const allUsers = isOrgWide
    ? await db.select().from(users)
    : session
      ? await db.select().from(users).where(eq(users.id, session.userId))
      : [];
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  // Live classroom leaderboard (Org Admin / Instructor view)
  const boardMap = new Map<
    string,
    {
      name: string;
      department: string;
      decisions: number;
      correct: number;
      modulesCompleted: number;
      xp: number;
    }
  >();

  if (isOrgWide) {
    for (const ev of actionable) {
      const usr = ev.userId ? userMap.get(ev.userId) : null;
      const key = ev.userId || ev.guestSessionId || "guest";
      const entry = boardMap.get(key) ?? {
        name: usr ? usr.name : `Guest (${key.slice(-4)})`,
        department: usr ? usr.department : "Guest Sandbox",
        decisions: 0,
        correct: 0,
        modulesCompleted: 0,
        xp: 0,
      };
      entry.decisions += 1;
      if (ev.isCorrect) {
        entry.correct += 1;
        const scn = scenarioMap.get(ev.scenarioId);
        entry.xp += getLevelMeta(scn?.difficultyTier).xpPerCorrect;
      }
      boardMap.set(key, entry);
    }
    for (const prog of allProgress) {
      if (!prog.completed) continue;
      const usr = prog.userId ? userMap.get(prog.userId) : null;
      const key = prog.userId || prog.guestSessionId || "guest";
      const entry = boardMap.get(key) ?? {
        name: usr ? usr.name : `Guest (${key.slice(-4)})`,
        department: usr ? usr.department : "Guest Sandbox",
        decisions: 0,
        correct: 0,
        modulesCompleted: 0,
        xp: 0,
      };
      entry.modulesCompleted += 1;
      entry.xp += 25;
      boardMap.set(key, entry);
    }
  }

  const leaderboard = Array.from(boardMap.values())
    .sort((a, b) => b.xp - a.xp || b.correct - a.correct)
    .slice(0, 15);

  return NextResponse.json({
    scope: isOrgWide ? "organization" : "personal",
    summary: {
      totalDecisions: totalActions,
      accuracyRate:
        totalActions > 0 ? Math.round((correctActions / totalActions) * 100) : 0,
      reportedCount,
      clickedCount,
      credSubmittedCount,
      avgResponseSeconds: Math.round(avgResponseMs / 100) / 10,
      completedModules: allProgress.filter((p) => p.completed).length,
      totalXp,
    },
    channelStats,
    tierStats,
    leaderboard,
    recentEvents: actionable.slice(0, 20).map((ev) => {
      const scn = scenarioMap.get(ev.scenarioId);
      const usr = ev.userId ? userMap.get(ev.userId) : null;
      return {
        id: ev.id,
        scenarioTitle: scn?.title ?? ev.scenarioId,
        channel: scn?.channel ?? "email",
        actor: usr ? `${usr.name} (${usr.department})` : "Guest Sandbox",
        action: ev.action,
        isCorrect: ev.isCorrect,
        responseTimeMs: ev.responseTimeMs,
        createdAt: ev.createdAt,
      };
    }),
  });
}

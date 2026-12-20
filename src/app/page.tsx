"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  GraduationCap,
  Volume2,
  Mic,
  MailWarning,
  BookOpen,
  BarChart3,
  Wrench,
  Swords,
} from "lucide-react";
import { LEVELS, type DifficultyTier } from "@/lib/levels";
import { useLevel } from "@/components/LevelContext";

export default function HomePage() {
  const router = useRouter();
  const { selectedLevel, setSelectedLevel } = useLevel();

  function launchLevel(tier: DifficultyTier, target: "/simulator" | "/training") {
    setSelectedLevel(tier);
    router.push(target);
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-7 sm:p-9">
        <div className="max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-mono font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              5 TIERS • CLASS 1–5 TO MASTER&apos;S
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-[11px] font-mono font-medium">
              <Volume2 className="h-3.5 w-3.5" />
              LIVE PACKET LAB &amp; VOICE
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 leading-tight">
            Enterprise Cybersecurity Awareness &amp; Attack Simulation
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
            Watch real attack kill-chains hop across your network packet by
            packet, compare <strong className="text-rose-300">Insecure</strong>{" "}
            vs. <strong className="text-emerald-300">Secure</strong> setups side
            by side, and train teams or classrooms over local LAN with
            username-only login.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/lab"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors"
            >
              <Swords className="h-4 w-4" />
              Launch Animated Attack Lab
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/simulator"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors"
            >
              Inbox &amp; Chat Simulator
            </Link>
            <Link
              href="/training"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-100 transition-colors"
            >
              Training Programs
            </Link>
          </div>
        </div>
      </section>

      {/* Level Picker Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-400" />
            Choose Your Learning Level
          </h2>
          <button
            type="button"
            onClick={() => setSelectedLevel("all")}
            className={`text-xs px-3 py-1 rounded-full border cursor-pointer ${
              selectedLevel === "all"
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200"
            }`}
          >
            Show All Levels
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {LEVELS.map((lvl) => {
            const isActive = selectedLevel === lvl.tier;
            return (
              <div
                key={lvl.tier}
                className={`flex flex-col justify-between rounded-xl border bg-slate-900/60 p-4 space-y-4 transition-colors ${
                  isActive ? "border-emerald-400 ring-1 ring-emerald-500/40" : lvl.borderClass
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${lvl.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${lvl.dotClass}`} />
                      {lvl.gradeLabel}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      +{lvl.xpPerCorrect} XP
                    </span>
                  </div>
                  <h3 className={`text-base font-bold ${lvl.accentTextClass}`}>
                    {lvl.label}
                  </h3>
                  <p className="text-xs font-medium text-slate-200">
                    {lvl.subtitle}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {lvl.description}
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <p className="text-[10px] text-slate-500">{lvl.frameworkRef}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => launchLevel(lvl.tier, "/simulator")}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-[11px] font-semibold text-slate-100 cursor-pointer transition-colors"
                    >
                      Simulate
                    </button>
                    <button
                      type="button"
                      onClick={() => launchLevel(lvl.tier, "/training")}
                      className="px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-cyan-600 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
                    >
                      Learn
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature Quick Links */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/simulator"
          className="group rounded-xl border border-slate-800 bg-slate-900/60 hover:border-emerald-500/50 p-5 transition-colors"
        >
          <div className="h-10 w-10 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-3">
            <MailWarning className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-slate-100 group-hover:text-emerald-300">
            Voice-Enabled Simulator
          </h3>
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
            <Mic className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
            Email, Chat &amp; URL labs with hands-free narration and commands.
          </p>
        </Link>

        <Link
          href="/training"
          className="group rounded-xl border border-slate-800 bg-slate-900/60 hover:border-cyan-500/50 p-5 transition-colors"
        >
          <div className="h-10 w-10 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center mb-3">
            <BookOpen className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-slate-100 group-hover:text-cyan-300">
            Multi-Tier Training
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Structured lessons &amp; quizzes from Class 1–5 to Master&apos;s level.
          </p>
        </Link>

        <Link
          href="/analytics"
          className="group rounded-xl border border-slate-800 bg-slate-900/60 hover:border-amber-500/50 p-5 transition-colors"
        >
          <div className="h-10 w-10 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center mb-3">
            <BarChart3 className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-slate-100 group-hover:text-amber-300">
            Risk &amp; Telemetry
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Track detection rate, risky clicks, response speed, and completions.
          </p>
        </Link>

        <Link
          href="/cms"
          className="group rounded-xl border border-slate-800 bg-slate-900/60 hover:border-violet-500/50 p-5 transition-colors"
        >
          <div className="h-10 w-10 rounded-lg bg-violet-500/15 text-violet-400 flex items-center justify-center mb-3">
            <Wrench className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-slate-100 group-hover:text-violet-300">
            Authoring CMS
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Build custom training programs &amp; scenarios for any education tier.
          </p>
        </Link>
      </section>
    </div>
  );
}

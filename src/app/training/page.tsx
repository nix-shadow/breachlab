"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import { LevelSelectorBar, LevelBadge } from "@/components/LevelSelectorBar";
import { useLevel } from "@/components/LevelContext";

interface ProgramSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  difficultyTier: string;
  educationLevel: string;
  estimatedMinutes: number;
  moduleCount: number;
  completedModules: number;
}

export default function TrainingCatalogPage() {
  const { selectedLevel } = useLevel();
  const [programs, setPrograms] = useState<ProgramSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/programs", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setPrograms(data.programs ?? []);
        setLoading(false);
      });
  }, []);

  const visiblePrograms = programs.filter(
    (p) => selectedLevel === "all" || p.difficultyTier === selectedLevel
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">
          Cybersecurity Training Programs
        </h1>
        <p className="text-sm text-slate-400">
          Self-paced awareness courses across every level—from Class 1–5 basics
          to Master&apos;s red-team defense.
        </p>
      </div>

      <LevelSelectorBar />

      {loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-sm text-slate-400">
          Loading training programs...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePrograms.map((p) => {
            const pct =
              p.moduleCount > 0
                ? Math.round((p.completedModules / p.moduleCount) * 100)
                : 0;
            const done = p.moduleCount > 0 && p.completedModules >= p.moduleCount;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <LevelBadge tier={p.difficultyTier} />
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium capitalize">
                      {p.category}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-100">
                    {p.title}
                  </h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {p.description}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {p.estimatedMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      {p.completedModules}/{p.moduleCount} modules
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <Link
                    href={`/training/${p.slug}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-emerald-600 text-xs font-semibold text-slate-100 transition-colors"
                  >
                    {done ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                        Review Program
                      </>
                    ) : (
                      <>
                        Start / Continue
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

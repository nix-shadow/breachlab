"use client";

import { GraduationCap } from "lucide-react";
import { LEVELS, getLevelMeta } from "@/lib/levels";
import { useLevel, type LevelFilter } from "./LevelContext";

export function LevelSelectorBar() {
  const { selectedLevel, setSelectedLevel } = useLevel();

  const options: Array<{ id: LevelFilter; label: string; sub?: string; dot?: string }> = [
    { id: "all", label: "All Levels" },
    ...LEVELS.map((l) => ({
      id: l.tier as LevelFilter,
      label: l.shortLabel,
      sub: l.gradeLabel,
      dot: l.dotClass,
    })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-2">
      <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-slate-400">
        <GraduationCap className="h-3.5 w-3.5 text-emerald-400" />
        Level:
      </span>
      {options.map((opt) => {
        const active = selectedLevel === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setSelectedLevel(opt.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              active
                ? "bg-accent text-accent-ink"
                : "bg-slate-950/60 text-slate-300 border border-slate-800 hover:border-slate-600"
            }`}
          >
            {opt.dot && (
              <span
                className={`h-2 w-2 rounded-full ${active ? "bg-white" : opt.dot}`}
              />
            )}
            <span>{opt.label}</span>
            {opt.sub && (
              <span
                className={`text-[10px] ${active ? "text-emerald-100" : "text-slate-500"}`}
              >
                {opt.sub}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function LevelBadge({ tier }: { tier?: string | null }) {
  const meta = getLevelMeta(tier);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.shortLabel} • {meta.gradeLabel}
    </span>
  );
}

"use client";

import { Check, Lock } from "lucide-react";
import type { PhaseMeta } from "@/lib/phases";
import type { PacketStep } from "@/lib/killchains";

export function PhaseTimeline({
  steps,
  meta,
  currentIndex,
  blockedIndex,
  onSelect,
}: {
  steps: PacketStep[];
  meta: PhaseMeta[];
  currentIndex: number;
  blockedIndex: number | null;
  onSelect: (idx: number) => void;
}) {
  return (
    <div
      className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5"
      aria-label="Attack phase timeline"
    >
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {steps.map((s, idx) => {
          const m = meta[idx];
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isBlocked = blockedIndex === idx;
          return (
            <div key={s.id} className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onSelect(idx)}
                title={`${m?.tactic ?? ""} — ${s.title}`}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  isBlocked
                    ? "border-emerald-500/70 bg-emerald-950/40 text-emerald-200"
                    : isCurrent
                      ? "border-cyan-400 bg-cyan-600/25 text-cyan-100"
                      : isDone
                        ? "border-slate-600 bg-slate-800 text-slate-200"
                        : "border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                }`}
              >
                {isBlocked ? (
                  <Lock className="h-3 w-3 text-emerald-300" />
                ) : isDone ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <span className="font-mono text-[10px]">{idx + 1}</span>
                )}
                <span className="max-w-[130px] truncate">
                  {m?.tactic ?? s.packetLabel}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <span
                  className={`h-px w-3 ${isDone || isBlocked ? "bg-emerald-500/60" : "bg-slate-700"}`}
                />
              )}
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-500 pt-1">
        <span className="text-cyan-300 font-medium">{meta[currentIndex]?.dwellLabel}</span>
        {" • "}
        {meta[currentIndex]?.detectionOpportunity}
      </p>
    </div>
  );
}

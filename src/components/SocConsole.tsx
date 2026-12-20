"use client";

import { Siren, ShieldCheck, Eye, Lock } from "lucide-react";
import { getStepTelemetry, type PacketStep } from "@/lib/killchains";
import type { PhaseMeta } from "@/lib/phases";

/**
 * SOC detection view (Phase B): one alert row per phase up to the current
 * position. Status derives purely from playback state:
 *  - BLOCKED: defense shield or safe victim choice stopped this phase
 *  - FIRING NOW: this is the current phase and a detection exists
 *  - MISSED WINDOW: phase passed with its detection opportunity unacted-on
 *  - PENDING: not reached yet
 * Clicking a row jumps the lab to that phase.
 */
export function SocConsole({
  steps,
  meta,
  currentIndex,
  blockedIndex,
  blockedReason,
  onSelect,
}: {
  steps: PacketStep[];
  meta: PhaseMeta[];
  currentIndex: number;
  blockedIndex: number | null;
  /** Why the blocked phase stopped (shield name or safe-choice label). */
  blockedReason?: string | null;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
      <div className="flex items-center gap-2 px-3.5 py-2 border-b border-slate-800 bg-slate-900/70">
        <Siren className="h-3.5 w-3.5 text-amber-300" />
        <span className="text-[11px] font-mono font-bold tracking-wider text-slate-200">
          SOC CONSOLE — detections as the attack unfolds
        </span>
        <span className="ml-auto text-[10px] font-mono text-slate-500">
          click an alert to jump to its phase
        </span>
      </div>
      <div className="divide-y divide-slate-800/70">
        {steps.map((s, idx) => {
          const m = meta[idx];
          const tel = getStepTelemetry(s);
          const isBlocked = blockedIndex === idx;
          const isCurrent = idx === currentIndex;
          const isPast = idx < currentIndex;
          const isFuture = idx > currentIndex && !isBlocked;
          const status = isBlocked
            ? "BLOCKED"
            : isCurrent
              ? "FIRING NOW"
              : isPast
                ? "MISSED WINDOW"
                : "PENDING";
          const statusCls = isBlocked
            ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
            : isCurrent
              ? "border-rose-500/60 bg-rose-500/15 text-rose-200 animate-pulse"
              : isPast
                ? "border-amber-500/50 bg-amber-500/10 text-amber-200"
                : "border-slate-700 bg-slate-800/60 text-slate-500";
          const StatusIcon = isBlocked ? ShieldCheck : isCurrent ? Eye : Lock;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(idx)}
              className={`w-full text-left px-3.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 cursor-pointer transition-colors hover:bg-slate-900 ${
                isFuture ? "opacity-45" : ""
              }`}
            >
              <span
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-mono font-bold shrink-0 ${statusCls}`}
              >
                <StatusIcon className="h-2.5 w-2.5" />
                {status}
              </span>
              <span className="text-[11px] font-semibold text-slate-200 shrink-0">
                {m?.tactic ?? "Phase"}
              </span>
              {s.mitreId && (
                <span className="text-[10px] font-mono text-cyan-300 shrink-0">{s.mitreId}</span>
              )}
              <span className="font-mono text-[10.5px] text-slate-400 truncate min-w-0 flex-1">
                {tel.src} → {tel.dst} ({tel.port}) • {s.artifactTitle}
              </span>
              <span className="text-[10.5px] text-slate-500 basis-full sm:basis-auto sm:max-w-[46%] sm:text-right">
                {isBlocked && blockedReason
                  ? `Stopped: ${blockedReason}`
                  : (m?.detectionOpportunity ?? "")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

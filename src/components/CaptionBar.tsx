"use client";

import { Captions } from "lucide-react";
import type { PhaseMeta } from "@/lib/phases";
import type { PacketStep } from "@/lib/killchains";

/**
 * Phase F presenter caption: projector-readable phase title + plain-language
 * explanation. Inline under the timeline in Simple mode; fixed bottom overlay
 * in presenter mode.
 */
export function CaptionBar({
  meta,
  step,
  fixed = false,
}: {
  meta: PhaseMeta;
  step: PacketStep;
  fixed?: boolean;
}) {
  const title = step.title.replace(/^\d+\.\s*/, "");
  const body = (
    <>
      <div className="flex items-center gap-2 min-w-0">
        <Captions className="h-4 w-4 text-cyan-300 shrink-0" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300 shrink-0">
          {meta.tactic}
        </span>
        <span className="text-sm font-bold text-slate-50 truncate">{title}</span>
      </div>
      <p className="text-[11px] text-slate-300 leading-snug">{meta.simpleNarration ?? step.narration}</p>
      <p className="text-[10px] font-mono text-slate-500">
        {meta.dwellLabel}
        {step.mitreId ? ` • ${step.mitreId}` : ""}
      </p>
    </>
  );

  if (fixed) {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 px-4 pb-3 pointer-events-none">
        <div className="mx-auto max-w-4xl rounded-2xl border border-cyan-500/40 bg-slate-950/95 shadow-2xl px-5 py-3.5 space-y-1 animate-fade-up">
          {body}
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/15 px-4 py-3 space-y-1 animate-fade-up">
      {body}
    </div>
  );
}

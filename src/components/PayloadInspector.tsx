"use client";

import { useEffect, useState } from "react";
import {
  X,
  Eye,
  Link2,
  Fingerprint,
  Code2,
  ShieldAlert,
  MousePointerClick,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { VictimScene } from "@/components/VictimScene";
import type { PacketStep } from "@/lib/killchains";
import type { PhaseMeta } from "@/lib/phases";
import type { PayloadSpec } from "@/lib/payloads";

const VERDICT_CLS: Record<PayloadSpec["embeds"][number]["verdict"], string> = {
  malicious: "bg-rose-500/20 text-rose-200 border-rose-500/40",
  suspicious: "bg-amber-500/20 text-amber-200 border-amber-500/40",
  "benign-looking": "bg-slate-700/60 text-slate-300 border-slate-600",
};

/**
 * Payload X-Ray drawer (Phase E): the exact contents an attacker sent in the
 * selected phase/scenario — victim view, embedded contents decoded, and
 * deception anatomy. All embeds are inert text (simulated destinations).
 */
export function PayloadInspector({
  spec,
  meta,
  step,
  packetLabel,
  onClose,
  onPrevPacket,
  onNextPacket,
  hasPrev,
  hasNext,
}: {
  spec: PayloadSpec;
  meta: PhaseMeta;
  step: PacketStep;
  packetLabel?: string;
  onClose: () => void;
  /** Phase F: navigate packets within the phase without closing the drawer. */
  onPrevPacket?: () => void;
  onNextPacket?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}) {
  const [tab, setTab] = useState<"victim" | "embedded" | "anatomy">("victim");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const tabBtn = (id: typeof tab, label: string, Icon: typeof Eye) => (
    <button
      key={id}
      type="button"
      aria-pressed={tab === id}
      onClick={() => setTab(id)}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
        tab === id ? "bg-cyan-600 text-white" : "bg-slate-800 text-slate-300 hover:text-white"
      }`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label={`Payload contents: ${spec.title}`}>
      <button
        type="button"
        aria-label="Close payload inspector"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 cursor-pointer"
      />
      <aside className="absolute right-0 top-0 h-full w-full sm:max-w-xl bg-slate-950 border-l border-slate-700 shadow-2xl overflow-y-auto animate-drawer-in">
        <div className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur border-b border-slate-800 px-4 py-3 space-y-2.5">
          <div className="flex items-start gap-2">
            <div className="min-w-0">
              <p className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-rose-300">
                Payload X-Ray {packetLabel ? `• ${packetLabel}` : ""}
              </p>
              <h2 className="text-sm font-bold text-slate-50 leading-snug">{spec.title}</h2>
              <p className="text-[10.5px] font-mono text-slate-500">
                kind: {spec.kind} • {meta.tactic}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-1 shrink-0">
              {(onPrevPacket || onNextPacket) && (
                <>
                  <button
                    type="button"
                    onClick={onPrevPacket}
                    disabled={!hasPrev}
                    aria-label="Previous packet"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onNextPacket}
                    disabled={!hasNext}
                    aria-label="Next packet"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Payload views">
            {tabBtn("victim", "Victim view", Eye)}
            {tabBtn("embedded", "Embedded contents", Link2)}
            {tabBtn("anatomy", "Deception anatomy", Fingerprint)}
          </div>
        </div>

        <div className="p-4 space-y-4">
          {tab === "victim" && (
            <>
              <VictimScene meta={meta} step={step} chosen={null} onChoice={() => {}} playing={false} />
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                  What the victim experiences
                </p>
                <p className="text-[12px] text-slate-300 leading-relaxed">{spec.victimNote}</p>
              </div>
            </>
          )}

          {tab === "embedded" && (
            <>
              <section className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <MousePointerClick className="h-3.5 w-3.5 text-cyan-300" /> Delivery envelope
                </h3>
                <dl className="rounded-lg border border-slate-800 bg-slate-900/70 divide-y divide-slate-800/70">
                  {spec.envelope.map((row, i) => (
                    <div key={i} className="grid grid-cols-[130px_1fr] gap-2 px-3 py-1.5 text-[11px]">
                      <dt className="font-mono text-slate-500">{row.label}</dt>
                      <dd className="font-mono text-slate-200 break-all">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {spec.codeBody && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Code2 className="h-3.5 w-3.5 text-rose-300" /> {spec.codeTitle}
                    <span className="ml-auto rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 px-1.5 py-0.5 text-[9px] font-mono font-bold">
                      SIMULATED / REDACTED
                    </span>
                  </h3>
                  <pre className="rounded-lg border border-rose-500/30 bg-rose-950/15 p-3 text-[11px] font-mono text-rose-100/90 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {spec.codeBody}
                  </pre>
                  {spec.codeNote && <p className="text-[11px] text-slate-400 leading-relaxed">{spec.codeNote}</p>}
                </section>
              )}

              <section className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-cyan-300" /> Embedded contents, decoded
                </h3>
                {spec.embeds.length === 0 && (
                  <p className="text-[11px] text-slate-500 rounded-lg border border-slate-800 p-3">
                    No links/files embedded in this phase — the deception is in the envelope above.
                  </p>
                )}
                {spec.embeds.map((e, i) => (
                  <div key={i} className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-100">{e.label}</span>
                      <span className={`ml-auto rounded border px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase ${VERDICT_CLS[e.verdict]}`}>
                        {e.verdict}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Victim sees: <span className="font-mono text-slate-200">{e.display}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 break-all">
                      Actually: <span className="font-mono text-rose-200">{e.actual}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{e.note}</p>
                  </div>
                ))}
                <p className="text-[10px] text-slate-500 flex items-center gap-1">
                  <ShieldAlert className="h-3 w-3 text-amber-300 shrink-0" />
                  Simulated destinations are inert text in this trainer — nothing here navigates outside.
                </p>
              </section>
            </>
          )}

          {tab === "anatomy" && (
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Fingerprint className="h-3.5 w-3.5 text-amber-300" /> How the deception works
              </h3>
              {spec.deception.map((d, i) => (
                <div key={i} className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 flex gap-2.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-600 text-white text-[10px] font-mono font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="text-[12px] font-semibold text-slate-100">{d.title}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      <span className="text-rose-300 font-semibold">Why it works: </span>
                      {d.why}
                    </p>
                    <p className="text-[11px] text-emerald-100/90 leading-relaxed">
                      <span className="text-emerald-300 font-semibold">The tell: </span>
                      {d.tell}
                    </p>
                  </div>
                </div>
              ))}
            </section>
          )}

          <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-3">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 mb-1">Ground truth</p>
            <p className="text-[12px] text-cyan-100/90 leading-relaxed">{spec.truthNote}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

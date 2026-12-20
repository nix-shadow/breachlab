"use client";

import { useEffect, useState } from "react";
import { Package, ShieldCheck, Swords, X } from "lucide-react";
import type { MicroPacket } from "@/lib/topology";

/**
 * Synced packet-by-packet journey for the current phase.
 * Attack mode cycles its micro-steps (reporting idx to the lab so the
 * architecture canvas chip stays in sync); Normal mode shows the benign
 * lifecycle. `override` swaps the whole list for the chain-level app
 * walkthrough ("how this app normally works"). Parent remounts per phase via
 * `key`. Frozen at choice gates and when blocked.
 */
export function PacketJourney({
  attackSteps,
  normalSteps,
  phaseKey,
  frozen,
  playing = true,
  speed = 1,
  onStepChange,
  onInspectPacket,
  override,
}: {
  attackSteps: MicroPacket[];
  normalSteps: MicroPacket[];
  phaseKey: string;
  frozen: boolean;
  /** Transport state: packet cycling only happens while Play is active. */
  playing?: boolean;
  speed?: number;
  onStepChange: (phaseKey: string, idx: number) => void;
  /** Phase E: click a packet row to open its Payload X-Ray contents. */
  onInspectPacket?: (idx: number) => void;
  /** Phase G: replace the list with a chain-level walkthrough. */
  override?: { label: string; steps: MicroPacket[]; onExit: () => void } | null;
}) {
  const [mode, setMode] = useState<"attack" | "normal">("attack");
  const [idx, setIdx] = useState(0);
  const steps = override ? override.steps : mode === "attack" ? attackSteps : normalSteps;

  useEffect(() => {
    onStepChange(phaseKey, override ? idx : mode === "attack" ? idx : -1);
  }, [idx, mode, phaseKey, onStepChange, override]);

  useEffect(() => {
    if (!playing || frozen || steps.length <= 1) return;
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % steps.length);
    }, Math.max(350, 950 / speed));
    return () => window.clearInterval(id);
  }, [playing, frozen, speed, steps.length, mode, override]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden h-full flex flex-col">
      <div className="flex flex-wrap items-center gap-2 px-3.5 py-2 border-b border-slate-800 bg-slate-900/70">
        <Package className="h-3.5 w-3.5 text-cyan-300" />
        <span className="text-[11px] font-mono font-bold tracking-wider text-slate-200">
          {override ? `APP WALKTHROUGH — ${override.label}` : "PACKET JOURNEY — this phase, wire by wire"}
        </span>
        {override ? (
          <button
            type="button"
            onClick={override.onExit}
            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[10.5px] font-semibold text-slate-200 cursor-pointer"
          >
            <X className="h-3 w-3" /> Exit walkthrough
          </button>
        ) : (
          <span className="ml-auto flex gap-1" role="group" aria-label="Journey mode">
            <button
              type="button"
              aria-pressed={mode === "attack"}
              onClick={() => { setMode("attack"); setIdx(0); }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                mode === "attack" ? "bg-rose-600 text-white" : "bg-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              <Swords className="h-3 w-3" /> Attack
            </button>
            <button
              type="button"
              aria-pressed={mode === "normal"}
              onClick={() => { setMode("normal"); setIdx(0); }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                mode === "normal" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              <ShieldCheck className="h-3 w-3" /> How it normally works
            </button>
          </span>
        )}
      </div>

      <ol className="divide-y divide-slate-800/70 overflow-y-auto">
        {steps.map((s, i) => {
          const isActive = i === idx;
          const rowTone = override ? "emerald" : mode;
          return (
            <li
              key={`${s.label}-${i}`}
              onClick={() => onInspectPacket?.(i)}
              title={onInspectPacket ? `Inspect contents of packet ${i + 1}: ${s.label}` : undefined}
              className={`flex items-start gap-2.5 px-3.5 py-2 ${onInspectPacket ? "cursor-pointer hover:bg-slate-900" : ""} ${
                isActive ? (rowTone === "attack" ? "bg-rose-950/40" : "bg-emerald-950/40") : ""
              }`}
            >
              <span
                className={`mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                  isActive
                    ? rowTone === "attack"
                      ? "bg-rose-600 text-white"
                      : "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className={`text-[11.5px] font-semibold ${isActive ? "text-slate-50" : "text-slate-300"}`}>
                  {s.label}
                  <span className="ml-2 font-mono text-[9.5px] font-medium text-slate-500">{s.proto}</span>
                  {s.dir === "res" && (
                    <span className="ml-1.5 font-mono text-[8.5px] font-bold uppercase text-emerald-400">response</span>
                  )}
                </p>
                <p className={`text-[10.5px] leading-snug ${isActive ? "text-slate-300" : "text-slate-500"}`}>
                  {s.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      {frozen && !override && mode === "attack" ? (
        <p className="px-3.5 py-1.5 text-[10px] font-mono text-amber-300 border-t border-slate-800">
          Journey frozen — victim decision / blocked at this packet.
        </p>
      ) : !playing ? (
        <p className="px-3.5 py-1.5 text-[10px] font-mono text-slate-400 border-t border-slate-800">
          Paused — press Play to animate packets.
        </p>
      ) : null}
    </div>
  );
}

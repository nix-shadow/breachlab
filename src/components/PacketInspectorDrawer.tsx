"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Activity } from "lucide-react";
import type { KillChain } from "@/lib/killchains";
import { getStepTelemetry } from "@/lib/killchains";
import type { PhaseMeta } from "@/lib/phases";

/**
 * Collapsible packet-level drawer: every completed/current phase as a flow
 * row (src -> dst, port, TLS, size) from that step's telemetry.
 */
export function PacketInspectorDrawer({
  chain,
  steps,
  meta,
  currentIndex,
}: {
  chain: KillChain;
  steps: KillChain["steps"];
  meta: PhaseMeta[];
  currentIndex: number;
}) {
  const [open, setOpen] = useState(true);
  void chain;
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-3.5 py-2 text-[11px] font-mono font-bold text-accent hover:text-slate-200 cursor-pointer"
        aria-expanded={open}
      >
        <Activity className="h-3.5 w-3.5" />
        PACKET INSPECTOR — phase flows on the wire
        <span className="ml-auto text-slate-500 font-normal">
          showing through phase {currentIndex + 1}/{steps.length}
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <div className="border-t border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-[10.5px] font-mono">
            <thead>
              <tr className="text-slate-500 border-b border-slate-800">
                <th className="px-3 py-1.5 font-medium">PHASE</th>
                <th className="px-3 py-1.5 font-medium">FLOW</th>
                <th className="px-3 py-1.5 font-medium">PATTERN</th>
                <th className="px-3 py-1.5 font-medium">TLS / ENC</th>
                <th className="px-3 py-1.5 font-medium">SIZE</th>
                <th className="px-3 py-1.5 font-medium">IMPACT</th>
              </tr>
            </thead>
            <tbody>
              {steps.slice(0, currentIndex + 1).map((s, i) => {
                const tel = getStepTelemetry(s);
                const isCurrent = i === currentIndex;
                return (
                  <tr
                    key={s.id}
                    className={
                      isCurrent
                        ? "bg-accent-soft text-slate-200 border-b border-slate-800/60"
                        : "text-slate-300 border-b border-slate-800/60"
                    }
                  >
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {i + 1}. {meta[i]?.tactic}
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {tel.src} → {tel.dst} ({tel.port})
                    </td>
                    <td className="px-3 py-1.5 uppercase">{meta[i]?.packetPattern}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap">{tel.tls}</td>
                    <td className="px-3 py-1.5">{tel.bytes}</td>
                    <td className="px-3 py-1.5 text-slate-400">{tel.impact}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

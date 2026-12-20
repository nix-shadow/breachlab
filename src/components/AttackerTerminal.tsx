"use client";

import { useEffect, useRef, useState } from "react";
import { Terminal, Wrench, ShieldCheck, Swords } from "lucide-react";
import type { ToolChip } from "@/lib/phases";

/**
 * Typewriter attacker terminal. Lines are revealed character-group by
 * character-group, synced to playback speed (speed multiplies reveal rate).
 * `phaseKey` changes reset the animation.
 */
export function AttackerTerminal({
  lines,
  speed = 1,
  playing = true,
  tools,
  title = "ATTACKER TERMINAL — kill-chain side",
}: {
  lines: string[];
  speed?: number;
  /** Transport state: typing only advances while Play is active. */
  playing?: boolean;
  /** Phase F: real tools used (attacker-side rose, defender-side emerald). */
  tools?: ToolChip[];
  title?: string;
}) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [typed, setTyped] = useState("");
  const lineIdxRef = useRef(0);
  const charIdxRef = useRef(0);

  // Parent remounts this component per phase via `key`, so refs start fresh.
  // Pausing halts the timer mid-line; resuming continues from the same spot.
  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    let timer: number | undefined;

    const tick = () => {
      if (cancelled) return;
      const lineIdx = lineIdxRef.current;
      const line = lines[lineIdx];
      if (line === undefined) return;
      const charIdx = charIdxRef.current;
      if (charIdx <= line.length) {
        setTyped(line.slice(0, charIdx));
        charIdxRef.current = charIdx + (line.startsWith("$") || line.startsWith("PS") ? 3 : 5);
        timer = window.setTimeout(tick, Math.max(6, 26 / speed));
      } else {
        setVisibleCount(lineIdx + 1);
        setTyped("");
        lineIdxRef.current = lineIdx + 1;
        charIdxRef.current = 0;
        if (lineIdxRef.current < lines.length) timer = window.setTimeout(tick, Math.max(40, 180 / speed));
      }
    };
    timer = window.setTimeout(tick, 120);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [lines, speed, playing]);

  const currentLine = lines[visibleCount] ?? "";
  const displayTyped = typed || (!playing && currentLine ? currentLine : "");

  return (
    <div className="rounded-xl border border-rose-900/60 bg-black/85 overflow-hidden flex flex-col h-full">
      <div className="flex items-center gap-2 px-3.5 py-2 border-b border-rose-950 bg-rose-950/30">
        <Terminal className="h-3.5 w-3.5 text-rose-400" />
        <span className="text-[10px] font-mono font-bold tracking-wider text-rose-300">
          {title}
        </span>
        <span className="ml-auto flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500/70" />
          <span className="h-2 w-2 rounded-full bg-amber-500/70" />
          <span className="h-2 w-2 rounded-full bg-emerald-500/70" />
        </span>
      </div>
      {tools && tools.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-3.5 py-1.5 border-b border-slate-800/80">
          <Wrench className="h-3 w-3 text-slate-500" />
          {tools.map((t) => (
            <span
              key={`${t.side}-${t.name}`}
              title={t.side === "attacker" ? "Attacker-side tool" : "Defender-side tool"}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-mono font-semibold ${
                t.side === "attacker"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              }`}
            >
              {t.side === "attacker" ? <Swords className="h-2.5 w-2.5" /> : <ShieldCheck className="h-2.5 w-2.5" />}
              {t.name}
            </span>
          ))}
        </div>
      )}
      <div className="p-3.5 font-mono text-[11.5px] leading-relaxed text-emerald-200/90 min-h-[118px]">
        {lines.slice(0, visibleCount).map((l, i) => (
          <p key={i} className={l.startsWith("$") || l.startsWith("PS") ? "text-emerald-300" : "text-emerald-200/75"}>
            {l.startsWith("$") || l.startsWith("PS") ? <span className="text-cyan-300">{l.slice(0, l.indexOf(" ") + 1)}</span> : null}
            {l.startsWith("$") || l.startsWith("PS") ? l.slice(l.indexOf(" ") + 1) : l}
          </p>
        ))}
        {visibleCount < lines.length && (
          <p className="text-emerald-200/90">
            {displayTyped}
            <span
              className="inline-block w-[7px] h-[13px] bg-emerald-300 align-[-2px] ml-0.5 animate-pulse"
              style={{ animationPlayState: playing ? "running" : "paused" }}
            />
          </p>
        )}
        {visibleCount >= lines.length && lines.length > 0 && (
          <p className="text-emerald-400/70">
            <span className="text-cyan-300">attacker@ops:~$</span>{" "}
            <span className="inline-block w-[7px] h-[13px] bg-emerald-300/80 align-[-2px] animate-pulse" />
          </p>
        )}
      </div>
    </div>
  );
}

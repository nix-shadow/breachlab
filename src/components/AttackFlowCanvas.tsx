"use client";

import { useEffect, useRef } from "react";
import {
  Skull,
  Server,
  ShieldCheck,
  ShieldOff,
  Laptop,
  Globe,
  KeyRound,
  Cloud,
  Database,
} from "lucide-react";
import { getStepTelemetry, type FlowNode, type KillChain } from "@/lib/killchains";

const COLOR_HEX: Record<string, string> = {
  red: "#f43f5e",
  amber: "#f59e0b",
  cyan: "#06b6d4",
  violet: "#8b5cf6",
  emerald: "#10b981",
};

function renderNodeIcon(kind: FlowNode["kind"], shieldActive: boolean) {
  const cls = "w-5 h-5";
  switch (kind) {
    case "attacker":
      return <Skull className={`${cls} text-rose-400`} />;
    case "defense":
      return shieldActive ? (
        <ShieldCheck className={`${cls} text-emerald-300`} />
      ) : (
        <ShieldOff className={`${cls} text-slate-500`} />
      );
    case "victim":
      return <Laptop className={`${cls} text-cyan-300`} />;
    case "proxy":
      return <Globe className={`${cls} text-amber-300`} />;
    case "idp":
      return <KeyRound className={`${cls} text-violet-300`} />;
    case "cloud":
      return <Cloud className={`${cls} text-sky-300`} />;
    case "c2":
      return <Database className={`${cls} text-rose-400`} />;
    default:
      return <Server className={`${cls} text-slate-300`} />;
  }
}

export function AttackFlowCanvas({
  chain,
  currentStepIndex,
  enabledDefenses,
  blockedAtStepIndex,
  breached,
  packetPattern,
  playing = true,
  onToggleDefense,
  onSelectStep,
}: {
  chain: KillChain;
  currentStepIndex: number;
  enabledDefenses: Record<string, boolean>;
  blockedAtStepIndex: number | null;
  breached: boolean;
  /** Current phase's wire pattern — bursts/beacons render follower packets. */
  packetPattern?: string;
  /** Transport state: packet motion pauses with lab Play/Pause. */
  playing?: boolean;
  onToggleDefense: (defenseId: string) => void;
  onSelectStep: (idx: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (playing) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }, [playing]);
  const nodeY = 102;
  const nodeMap = new Map(chain.nodes.map((n) => [n.id, { ...n, y: nodeY }]));
  const activeStep = chain.steps[currentStepIndex] ?? chain.steps[0];
  const tel = getStepTelemetry(activeStep);
  const armedCount = chain.defenses.filter((d) => enabledDefenses[d.id]).length;
  const posturePct = Math.round(
    (armedCount / Math.max(1, chain.defenses.length)) * 100
  );

  return (
    <div
      className={`relative rounded-xl border bg-slate-950/95 overflow-hidden transition-colors ${
        blockedAtStepIndex !== null
          ? "border-emerald-500/60"
          : breached
            ? "border-rose-500/70 animate-breach-flash"
            : "border-slate-800"
      }`}
    >
      {/* Subtle tactical dot grid */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #334155 1px, transparent 0)",
          backgroundSize: "22px 22px",
        }}
      />

      {/* Compact telemetry strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-800/80 bg-slate-900/60 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-3 text-slate-400">
          <span className="text-slate-200 font-semibold">{chain.mitreSummary}</span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline text-cyan-300">
            {tel.src} → {tel.dst} ({tel.port})
          </span>
          <span className="hidden md:inline text-slate-400">
            {tel.bytes} • {tel.tls}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded border font-semibold ${
              posturePct === 100
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            POSTURE: {posturePct}%
          </span>
          {blockedAtStepIndex !== null ? (
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold">
              BLOCKED
            </span>
          ) : breached ? (
            <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 font-semibold">
              BREACHED
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-medium">
              HOP {currentStepIndex + 1}/{chain.steps.length}
            </span>
          )}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 1000 205"
        className="relative z-10 w-full h-auto max-h-[210px] select-none"
        role="img"
        aria-label={`${chain.title} animated network flow`}
      >
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Edges & Animated Packets */}
        {chain.steps.map((step, idx) => {
          const from = nodeMap.get(step.from);
          const to = nodeMap.get(step.to);
          if (!from || !to) return null;

          const pathId = `edge-${chain.id}-${idx}`;
          const midX = (from.x + to.x) / 2;
          const curveOffset = idx % 2 === 0 ? -18 : 18;
          const midY = nodeY + curveOffset;
          const d = `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;

          const isPast = idx < currentStepIndex;
          const isActive = idx === currentStepIndex;
          const isBlockedEdge = blockedAtStepIndex === idx;
          const isAfterBlock =
            blockedAtStepIndex !== null && idx > blockedAtStepIndex;

          const strokeColor = isBlockedEdge
            ? COLOR_HEX.emerald
            : isActive
              ? COLOR_HEX[step.color]
              : isPast
                ? "#475569"
                : "#1e293b";

          return (
            <g
              key={step.id}
              onClick={() => onSelectStep(idx)}
              className="cursor-pointer"
            >
              <path
                id={pathId}
                d={d}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isActive ? 4 : isPast ? 3 : 2}
                strokeDasharray={isActive ? "8 6" : isAfterBlock ? "3 6" : "none"}
                style={isActive ? { animationPlayState: playing ? "running" : "paused" } : undefined}
                className={isActive && !isBlockedEdge ? "animate-packet-dash" : ""}
                opacity={isAfterBlock ? 0.3 : 1}
              />

              {isActive && !isBlockedEdge && (
                <g filter="url(#glow)">
                  <circle r="7.5" fill={COLOR_HEX[step.color]}>
                    <animateMotion dur="1.2s" repeatCount="indefinite">
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                  <circle r="3" fill="#ffffff">
                    <animateMotion dur="1.2s" repeatCount="indefinite">
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                  {/* Burst / beacon / exfil patterns get follower packets so the
                      wire feels busy: push flood, beacon jitter, chunked exfil. */}
                  {isActive &&
                    (packetPattern === "push" ||
                      packetPattern === "beacon" ||
                      packetPattern === "exfil" ||
                      packetPattern === "arp" ||
                      packetPattern === "redirect") && (
                      <>
                        <circle r="5" fill={COLOR_HEX[step.color]} opacity="0.75">
                          <animateMotion dur="1.2s" begin="-0.4s" repeatCount="indefinite">
                            <mpath href={`#${pathId}`} />
                          </animateMotion>
                        </circle>
                        <circle r="4" fill={COLOR_HEX[step.color]} opacity="0.5">
                          <animateMotion dur="1.2s" begin="-0.8s" repeatCount="indefinite">
                            <mpath href={`#${pathId}`} />
                          </animateMotion>
                        </circle>
                      </>
                    )}
                </g>
              )}

              {isBlockedEdge && (
                <g transform={`translate(${from.x + 28}, ${from.y})`}>
                  <circle
                    r="15"
                    fill="rgba(16, 185, 129, 0.2)"
                    stroke="#10b981"
                    strokeWidth="2"
                    className="animate-shield-pulse"
                  />
                  <text
                    y="4"
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    ✕
                  </text>
                </g>
              )}

              <g
                transform={`translate(${midX}, ${
                  idx % 2 === 0 ? nodeY - 30 : nodeY + 34
                })`}
              >
                <rect
                  x="-54"
                  y="-10"
                  width="108"
                  height="19"
                  rx="9.5"
                  fill={isBlockedEdge ? "#064e3b" : isActive ? "#0f172a" : "#020617"}
                  stroke={
                    isBlockedEdge
                      ? "#10b981"
                      : isActive
                        ? COLOR_HEX[step.color]
                        : "#334155"
                  }
                  strokeWidth={isActive ? 1.5 : 1}
                />
                <text
                  y="3"
                  textAnchor="middle"
                  fill={
                    isBlockedEdge
                      ? "#6ee7b7"
                      : isActive
                        ? "#f8fafc"
                        : "#64748b"
                  }
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {isBlockedEdge ? "BLOCKED" : step.packetLabel}
                </text>
              </g>
            </g>
          );
        })}

        {/* Nodes */}
        {chain.nodes.map((rawNode) => {
          const node = nodeMap.get(rawNode.id)!;
          const isDefense = node.kind === "defense" && Boolean(node.defenseId);
          const shieldActive = isDefense
            ? Boolean(enabledDefenses[node.defenseId!])
            : false;

          const isNodeActive =
            activeStep?.from === node.id || activeStep?.to === node.id;

          const borderStroke = isDefense
            ? shieldActive
              ? "#10b981"
              : "#475569"
            : node.kind === "attacker" || node.kind === "c2"
              ? "#f43f5e"
              : isNodeActive
                ? "#06b6d4"
                : "#334155";

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => {
                if (isDefense && node.defenseId) onToggleDefense(node.defenseId);
              }}
              className={isDefense ? "cursor-pointer" : ""}
            >
              {isDefense && shieldActive && (
                <circle
                  r="38"
                  fill="rgba(16, 185, 129, 0.12)"
                  stroke="#10b981"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  className="animate-shield-pulse"
                />
              )}
              <circle
                r="29"
                fill="#0f172a"
                stroke={borderStroke}
                strokeWidth={isNodeActive || shieldActive ? 3 : 2}
              />
              <foreignObject x="-10" y="-10" width="20" height="20">
                <div className="flex items-center justify-center w-5 h-5">
                  {renderNodeIcon(node.kind, shieldActive)}
                </div>
              </foreignObject>

              <text
                y="46"
                textAnchor="middle"
                fill="#f1f5f9"
                fontSize="12"
                fontWeight="700"
              >
                {node.label}
              </text>
              <text
                y="61"
                textAnchor="middle"
                fill={
                  isDefense ? (shieldActive ? "#6ee7b7" : "#94a3b8") : "#94a3b8"
                }
                fontSize="10"
                fontFamily="monospace"
              >
                {isDefense
                  ? shieldActive
                    ? "SHIELD: ON"
                    : "CLICK TO ARM"
                  : node.sublabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

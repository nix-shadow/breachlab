"use client";

import { useEffect, useRef } from "react";
import {
  Laptop,
  Smartphone,
  AppWindow,
  Mail,
  BookOpen,
  ShieldCheck,
  ShieldOff,
  Server,
  Database,
  KeyRound,
  Cloud,
  Globe,
  Skull,
  Wifi,
  Usb,
  Router,
  Gamepad2,
  FolderOpen,
  Terminal,
  Info,
  Swords,
  RotateCcw,
  Eye,
} from "lucide-react";
import {
  routeWire,
  type ComponentDef,
  type ComponentKind,
  type MicroPacket,
  type TopoDef,
} from "@/lib/topology";

function renderIcon(kind: ComponentKind, shieldActive: boolean, cls = "w-6 h-6") {
  switch (kind) {
    case "laptop": return <Laptop className={`${cls} text-cyan-300`} />;
    case "phone": return <Smartphone className={`${cls} text-cyan-300`} />;
    case "browser": return <AppWindow className={`${cls} text-sky-300`} />;
    case "mail": return <Mail className={`${cls} text-amber-300`} />;
    case "dns": return <BookOpen className={`${cls} text-slate-300`} />;
    case "shield":
      return shieldActive ? (
        <ShieldCheck className={`${cls} text-emerald-300`} />
      ) : (
        <ShieldOff className={`${cls} text-slate-500`} />
      );
    case "server": return <Server className={`${cls} text-slate-200`} />;
    case "database": return <Database className={`${cls} text-violet-300`} />;
    case "idp": return <KeyRound className={`${cls} text-violet-300`} />;
    case "cloud": return <Cloud className={`${cls} text-sky-300`} />;
    case "globe": return <Globe className={`${cls} text-amber-300`} />;
    case "skull": return <Skull className={`${cls} text-rose-400`} />;
    case "wifi": return <Wifi className={`${cls} text-amber-300`} />;
    case "usb": return <Usb className={`${cls} text-amber-300`} />;
    case "router": return <Router className={`${cls} text-slate-300`} />;
    case "game": return <Gamepad2 className={`${cls} text-emerald-300`} />;
    case "file": return <FolderOpen className={`${cls} text-amber-200`} />;
    case "terminal": return <Terminal className={`${cls} text-rose-300`} />;
    default: return <Server className={`${cls} text-slate-300`} />;
  }
}

const ZONES: { id: string; label: string; x: number; w: number; cls: string }[] = [
  { id: "attacker", label: "ATTACKER INFRASTRUCTURE", x: 15, w: 270, cls: "#881337" },
  { id: "network", label: "NETWORK / INTERNET", x: 300, w: 235, cls: "#78350f" },
  { id: "server", label: "USER DEVICE + ENTERPRISE SERVERS", x: 550, w: 435, cls: "#164e63" },
];

const PACKET_COLOR = { attacker: "#f43f5e", request: "#06b6d4", response: "#10b981" } as const;

export function ArchitectureCanvas({
  topo,
  title,
  micro,
  packetIdx,
  selectedId,
  enabledDefenses,
  blocked,
  breached,
  playing = true,
  walkthroughActive = false,
  onToggleWalkthrough,
  mitreSummary,
  onSelect,
  onInspectPacket,
}: {
  topo: TopoDef;
  title: string;
  micro: MicroPacket[];
  packetIdx: number;
  selectedId: string;
  enabledDefenses: Record<string, boolean>;
  blocked: boolean;
  breached: boolean;
  playing?: boolean;
  walkthroughActive?: boolean;
  onToggleWalkthrough?: () => void;
  mitreSummary?: string;
  onSelect: (id: string) => void;
  onInspectPacket?: () => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const prevPacketIdxRef = useRef(packetIdx);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (playing) {
      svg.unpauseAnimations();
    } else {
      if (packetIdx === 0 && prevPacketIdxRef.current !== 0) svg.setCurrentTime(0);
      svg.pauseAnimations();
    }
    prevPacketIdxRef.current = packetIdx;
  }, [playing, packetIdx]);

  const byId = new Map(topo.components.map((c) => [c.id, c]));
  const active = micro[packetIdx] ?? micro[0] ?? null;

  // Static wires: obstacle-aware, lane-offset so parallel links stay readable.
  const wirePaths = topo.wires.map((wire, wi) => {
    const from = byId.get(wire.from);
    const to = byId.get(wire.to);
    if (!from || !to) return null;
    return { key: `${wire.from}-${wire.to}`, ...routeWire(from, to, topo.components, wi) };
  });

  // Active packet path is built in the packet's TRUE direction (req/res).
  const activeFrom = active ? byId.get(active.fromId) : undefined;
  const activeTo = active ? byId.get(active.toId) : undefined;
  const activePath =
    activeFrom && activeTo ? routeWire(activeFrom, activeTo, topo.components, 0) : null;

  const packetColor = active
    ? activeFrom?.zone === "attacker"
      ? PACKET_COLOR.attacker
      : active.dir === "res"
        ? PACKET_COLOR.response
        : PACKET_COLOR.request
    : PACKET_COLOR.request;

  const badgeText = active
    ? `${active.proto.split(" ")[0]} ${active.label}`.slice(0, 30)
    : "";
  const badgeW = Math.max(44, badgeText.length * 5.4 + 14);

  return (
    <div
      className={`relative rounded-xl border bg-slate-950/95 overflow-hidden ${
        blocked
          ? "border-emerald-500/60"
          : breached
            ? "border-rose-500/70 animate-breach-flash"
            : "border-slate-800"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-800/80 bg-slate-900/60 text-[11px] font-mono">
        <span className="text-slate-200 font-semibold flex items-center gap-1.5">
          <Swords className="h-3.5 w-3.5 text-rose-300" /> {title} — live architecture
        </span>
        <span className="flex items-center gap-2">
          {onToggleWalkthrough && (
            <button
              type="button"
              aria-pressed={walkthroughActive}
              onClick={onToggleWalkthrough}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer border ${
                walkthroughActive
                  ? "bg-emerald-600 border-emerald-500 text-white"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
              }`}
            >
              {walkthroughActive ? <RotateCcw className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
              {walkthroughActive ? "Exit walkthrough" : "How this app normally works"}
            </button>
          )}
          {mitreSummary && <span className="text-slate-400 hidden md:inline">{mitreSummary}</span>}
          {blocked ? (
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold">BLOCKED</span>
          ) : breached ? (
            <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 font-semibold">BREACHED</span>
          ) : active ? (
            <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-200 font-medium">
              packet {packetIdx + 1}/{micro.length}: {active.label}
            </span>
          ) : null}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 1000 330"
        className="relative z-10 w-full h-auto select-none"
        role="img"
        aria-label={`${title} architecture diagram`}
      >
        <defs>
          <filter id="arch-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {[
            ["rose", PACKET_COLOR.attacker],
            ["cyan", PACKET_COLOR.request],
            ["emerald", PACKET_COLOR.response],
          ].map(([id, hex]) => (
            <marker
              key={id}
              id={`arch-arrow-${id}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill={hex} />
            </marker>
          ))}
        </defs>

        {/* Zones with machine counts */}
        {ZONES.map((z) => {
          const count = topo.components.filter((c) => c.zone === z.id).length;
          return (
            <g key={z.id}>
              <rect x={z.x} y={14} width={z.w} height={302} rx={12} fill={z.cls} opacity={0.13} stroke={z.cls} strokeWidth={1} />
              <text x={z.x + 14} y={36} fill="#94a3b8" fontSize="10" fontWeight="700" letterSpacing="1.5">
                {z.label} · {count}
              </text>
            </g>
          );
        })}

        {/* Static wires (obstacle-aware) */}
        {wirePaths.map(
          (wp) =>
            wp && (
              <path
                key={wp.key}
                d={wp.d}
                fill="none"
                stroke="#334155"
                strokeWidth={1.6}
                opacity={0.8}
              />
            )
        )}

        {/* Active packet: direction-correct path + arrowhead + moving badge + trail */}
        {active && activePath && (
          <g key={`packet-${packetIdx}-${active.fromId}-${active.toId}`}>
            <path id="arch-active-path" d={activePath.d} fill="none" stroke="none" />
            <path
              d={activePath.d}
              fill="none"
              stroke={blocked ? "#10b981" : packetColor}
              strokeWidth={3}
              strokeDasharray="7 5"
              opacity={0.9}
              markerEnd={`url(#arch-arrow-${
                blocked ? "emerald" : packetColor === PACKET_COLOR.attacker ? "rose" : packetColor === PACKET_COLOR.response ? "emerald" : "cyan"
              })`}
              style={{ animationPlayState: playing ? "running" : "paused" }}
              className="animate-packet-dash"
            />
            {!blocked && (
              <>
                <g
                  filter="url(#arch-glow)"
                  onClick={onInspectPacket}
                  style={{ cursor: onInspectPacket ? "pointer" : undefined }}
                >
                  <animateMotion dur="1.6s" repeatCount="indefinite">
                    <mpath href="#arch-active-path" />
                  </animateMotion>
                  <rect x={-badgeW / 2} y={-9} width={badgeW} height={18} rx={9} fill="#0f172a" stroke={packetColor} strokeWidth={1.2} />
                  <text y={3.5} textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                    {badgeText}
                  </text>
                </g>
                <circle r="4.5" fill={packetColor} opacity="0.55">
                  <animateMotion dur="1.6s" begin="-0.28s" repeatCount="indefinite">
                    <mpath href="#arch-active-path" />
                  </animateMotion>
                </circle>
                <circle r="3.2" fill={packetColor} opacity="0.3">
                  <animateMotion dur="1.6s" begin="-0.56s" repeatCount="indefinite">
                    <mpath href="#arch-active-path" />
                  </animateMotion>
                </circle>
              </>
            )}
            {blocked && (
              <g transform={`translate(${activePath.mid.x}, ${activePath.mid.y})`}>
                <circle r="13" fill="rgba(16,185,129,0.2)" stroke="#10b981" strokeWidth="2" className="animate-shield-pulse" />
                <text y="4" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">✕</text>
              </g>
            )}
            <g transform={`translate(${activePath.mid.x}, ${activePath.mid.y - 14})`}>
              <rect x={-46} y={-8} width={92} height={15} rx={7.5} fill="#020617" stroke={packetColor} strokeWidth={0.8} opacity={0.95} />
              <text y={2.8} textAnchor="middle" fill={packetColor} fontSize="7.5" fontFamily="monospace" fontWeight="700">
                {active.proto.toUpperCase().slice(0, 18)}
              </text>
            </g>
          </g>
        )}

        {/* Machines */}
        {topo.components.map((c, ci) => {
          const isShield = c.kind === "shield" && Boolean(c.defenseId);
          const shieldOn = isShield ? Boolean(enabledDefenses[c.defenseId!]) : false;
          const isProcessing = active != null && !blocked && active.toId === c.id;
          const isSelected = selectedId === c.id;
          const border = isSelected
            ? "#f8fafc"
            : isShield
              ? shieldOn
                ? "#10b981"
                : "#475569"
              : c.zone === "attacker"
                ? "#f43f5e"
                : c.zone === "network"
                  ? "#f59e0b"
                  : "#06b6d4";
          const dimmed = playing && active != null && c.id !== active.fromId && c.id !== active.toId && !isSelected;
          return (
            <g
              key={c.id}
              transform={`translate(${c.x}, ${c.y})`}
              onClick={() => onSelect(c.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(c.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`${c.label} (${c.sublabel}). ${c.role}`}
              className="cursor-pointer animate-fade-in focus:outline-none"
              style={{ opacity: dimmed ? 0.45 : 1, animationDelay: `${ci * 60}ms` }}
            >
              <title>{`${c.label} (${c.sublabel}) — ${c.role}`}</title>
              {isProcessing && (
                <circle r="38" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="4 4" className="animate-component-pulse" />
              )}
              {isShield && shieldOn && (
                <circle r="40" fill="rgba(16,185,129,0.10)" stroke="#10b981" strokeWidth="1.2" strokeDasharray="4 4" className="animate-shield-pulse" />
              )}
              <circle r="30" fill="#0f172a" stroke={border} strokeWidth={isSelected || isProcessing ? 3 : 2} />
              <foreignObject x="-12" y="-12" width="24" height="24">
                <div className="flex items-center justify-center w-6 h-6">{renderIcon(c.kind, shieldOn)}</div>
              </foreignObject>
              <text y="47" textAnchor="middle" fill="#f1f5f9" fontSize="11.5" fontWeight="700">
                {c.label}
              </text>
              <text y="60" textAnchor="middle" fill={isShield ? (shieldOn ? "#6ee7b7" : "#94a3b8") : "#94a3b8"} fontSize="9" fontFamily="monospace">
                {isShield ? (shieldOn ? "SHIELD: ON" : "CLICK TO ARM") : c.sublabel}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-1 text-[10px] font-mono text-slate-400">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: PACKET_COLOR.attacker }} /> attacker packet</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: PACKET_COLOR.request }} /> request</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: PACKET_COLOR.response }} /> response</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> shield armed</span>
        <span className="text-slate-500">click / Enter any machine to inspect it</span>
      </div>
      <p className="px-4 pb-2.5 text-[10.5px] text-slate-500 font-mono">
        Red packet = attack traffic for this phase; the badge names what is on the wire. Wires bend around machines so the path is readable.
      </p>
    </div>
  );
}

export function ComponentInspector({ comp }: { comp: ComponentDef }) {
  const zoneLabel =
    comp.zone === "attacker" ? "Attacker infrastructure" : comp.zone === "network" ? "Network / Internet" : "User device + enterprise servers";
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5 h-full">
      <div className="flex items-start gap-2.5">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-950 border border-slate-700 shrink-0">
          {renderIcon(comp.kind, Boolean(comp.defenseId), "w-5 h-5")}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-100 truncate">{comp.label}</p>
          <p className="text-[10.5px] font-mono text-slate-400 truncate">
            {comp.sublabel} • {zoneLabel}
          </p>
        </div>
        <Info className="h-3.5 w-3.5 text-cyan-300 shrink-0 ml-auto mt-0.5" />
      </div>
      <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
        <p className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-emerald-300 mb-1">Normal role</p>
        <p className="text-[11.5px] text-slate-300 leading-relaxed">{comp.role}</p>
      </div>
      <div className="rounded-lg bg-rose-950/25 border border-rose-500/30 p-2.5">
        <p className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-rose-300 mb-1">In this attack</p>
        <p className="text-[11.5px] text-rose-100/90 leading-relaxed">{comp.attackUse}</p>
      </div>
    </div>
  );
}

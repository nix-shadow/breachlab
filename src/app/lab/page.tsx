"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  ShieldAlert,
  Volume2,
  VolumeX,
  Zap,
  Trophy,
  Terminal,
  CheckCircle2,
  XCircle,
  Columns2,
  FileCode2,
  AudioLines,
  BookOpen,
  GraduationCap,
  Cpu,
  Projector,
  X,
} from "lucide-react";
import {
  ATTACK_CATEGORIES,
  KILL_CHAINS,
  getStepTelemetry,
  type AttackCategory,
  type KillChain,
} from "@/lib/killchains";
import { AttackFlowCanvas } from "@/components/AttackFlowCanvas";
import { PhaseTimeline } from "@/components/PhaseTimeline";
import { VictimScene } from "@/components/VictimScene";
import { AttackerTerminal } from "@/components/AttackerTerminal";
import { PacketInspectorDrawer } from "@/components/PacketInspectorDrawer";
import { SocConsole } from "@/components/SocConsole";
import { ArchitectureCanvas, ComponentInspector } from "@/components/ArchitectureCanvas";
import { PacketJourney } from "@/components/PacketJourney";
import { getTopo, microStepsFor, normalStepsFor, normalWalkthroughFor } from "@/lib/topology";
import { PayloadInspector } from "@/components/PayloadInspector";
import { payloadFor } from "@/lib/payloads";
import { CaptionBar } from "@/components/CaptionBar";
import { GLOSSARY, TERMS_BY_PATTERN } from "@/lib/glossary";
import { ScanSearch } from "lucide-react";
import { Network, Workflow } from "lucide-react";
import { useLevel, type LevelFilter } from "@/components/LevelContext";
import { LEVELS } from "@/lib/levels";
import { pickBestVoice } from "@/lib/voice";
import { buildPhases, type VictimChoice } from "@/lib/phases";
import {
  playBreachAlert,
  playPacketHop,
  playShieldBlock,
  playVictoryChime,
  playPushBuzz,
  playBeaconTick,
  playEncryptTicks,
} from "@/lib/sfx";

function getDefenderRank(xp: number): string {
  if (xp >= 1000) return "Master Defender";
  if (xp >= 500) return "Security Architect";
  if (xp >= 200) return "SOC Analyst";
  return "Cyber Cadet";
}

export default function AttackLabPage() {
  const { selectedLevel, setSelectedLevel } = useLevel();
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | AttackCategory
  >("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("all");

  const levelChains = useMemo(
    () =>
      KILL_CHAINS.filter(
        (c) => selectedLevel === "all" || c.tier === selectedLevel
      ),
    [selectedLevel]
  );

  const categoryChains = useMemo(
    () =>
      levelChains.filter(
        (c) => selectedCategory === "all" || c.category === selectedCategory
      ),
    [levelChains, selectedCategory]
  );

  const availableSubcategories = useMemo(
    () => Array.from(new Set(categoryChains.map((c) => c.subcategory))),
    [categoryChains]
  );

  const visibleChains = useMemo(
    () =>
      categoryChains.filter(
        (c) =>
          selectedSubcategory === "all" || c.subcategory === selectedSubcategory
      ),
    [categoryChains, selectedSubcategory]
  );

  const [chainId, setChainId] = useState<string>("kc-arp-mitm");
  const chain: KillChain =
    visibleChains.find((c) => c.id === chainId) ??
    visibleChains[0] ??
    categoryChains[0] ??
    KILL_CHAINS[0];

  // Realistic phase expansion: recon -> resource dev -> original steps (enriched)
  // -> persistence/C2/impact. `displayChain` is drop-in for the canvas/engine.
  const builtPhases = useMemo(() => buildPhases(chain), [chain]);
  const phaseSteps = builtPhases.steps;
  const phaseMeta = builtPhases.meta;
  const displayChain: KillChain = { ...chain, steps: phaseSteps };

  const [mode, setMode] = useState<"teach" | "wave">("teach");
  const [inspectorTab, setInspectorTab] = useState<
    "packet" | "guide" | "compare" | "diff"
  >("packet");
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [narrationOn, setNarrationOn] = useState(false);
  const [enabledDefenses, setEnabledDefenses] = useState<Record<string, boolean>>(
    {}
  );

  // Phase C: architecture vs flow view, synced packet index, inspected machine
  const [viewMode, setViewMode] = useState<"architecture" | "flow">("architecture");
  const [walkthroughOn, setWalkthroughOn] = useState(false);
  const [packetSync, setPacketSync] = useState<{ key: string; idx: number }>({ key: "", idx: -1 });
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  // Phase E: Payload X-Ray snapshot (phase/packet captured at open time)
  const [payloadView, setPayloadView] = useState<{ phaseIdx: number; packetIdx: number } | null>(null);

  // Phase F: dual-audience + presenter + toasts + glossary
  const [audience, setAudience] = useState<"simple" | "expert">("simple");
  const [presenter, setPresenter] = useState(false);
  const [glossaryTermId, setGlossaryTermId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<
    { id: number; kind: "success" | "warning" | "error" | "info"; title: string; body: string }[]
  >([]);

  function pushToast(kind: "success" | "warning" | "error" | "info", title: string, body: string) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, kind, title, body }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5200);
  }
  const handlePacketStep = useCallback((key: string, idx: number) => {
    setPacketSync((prev) => (prev.key === key && prev.idx === idx ? prev : { key, idx }));
  }, []);

  // Victim choice gates (per expanded phase id)
  const [victimChoices, setVictimChoices] = useState<Record<string, VictimChoice>>({});
  const [choiceHint, setChoiceHint] = useState("");

  // Gamified Wave stats
  const [waveXp, setWaveXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [waveFeedback, setWaveFeedback] = useState<string>("");
  const lastSoundStepRef = useRef<string>("");
  const lastNarratedKeyRef = useRef<string>("");
  const lastLoggedWaveRef = useRef<string>("");
  const lastBreachLogRef = useRef<string>("");

  function logWaveOutcome(
    outcome: "blocked" | "breached",
    defenseName?: string
  ) {
    const key = `${chain.id}-${outcome}-${stepIdx}`;
    if (lastLoggedWaveRef.current === key) return;
    lastLoggedWaveRef.current = key;
    void fetch("/api/lab/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chainId: chain.id,
        chainTitle: chain.shortTitle,
        tier: chain.tier,
        outcome,
        defenseName,
      }),
    }).catch(() => {});
  }

  const blockedAtStepIndex = useMemo(() => {
    for (let i = 0; i <= stepIdx; i++) {
      const s = phaseSteps[i];
      if (s?.blockedByDefenseId && enabledDefenses[s.blockedByDefenseId]) {
        return i;
      }
      const ch = victimChoices[phaseMeta[i]?.id ?? ""];
      if (ch?.safe) return i;
    }
    return null;
  }, [phaseSteps, phaseMeta, stepIdx, enabledDefenses, victimChoices]);

  const activeStep = phaseSteps[stepIdx] ?? phaseSteps[0];
  const activeMeta = phaseMeta[stepIdx] ?? phaseMeta[0];
  const pendingChoice =
    activeMeta?.victimChoices && !victimChoices[activeMeta.id] ? activeMeta : null;
  const tel = getStepTelemetry(activeStep);
  const breached =
    blockedAtStepIndex === null && stepIdx >= phaseSteps.length - 1;

  // Phase C topology + packet micro-scripts for the active phase
  const topo = useMemo(() => getTopo(chain.id), [chain.id]);
  const attackMicro = useMemo(
    () => microStepsFor(topo, activeMeta, activeStep),
    [topo, activeMeta, activeStep]
  );
  const normalMicro = useMemo(
    () => normalStepsFor(topo, activeMeta),
    [topo, activeMeta]
  );
  const phaseKey = `${chain.id}-${stepIdx}`;
  // Phase G walkthrough: the benign app lifecycle on the same topology.
  const walkthroughMicro = useMemo(
    () => normalWalkthroughFor(topo, chain.category),
    [topo, chain.category]
  );
  const syncKey = walkthroughOn ? `${chain.id}-walkthrough` : phaseKey;
  const effectivePacketIdx = packetSync.key === syncKey ? Math.max(0, packetSync.idx) : 0;
  const canvasMicro = walkthroughOn ? walkthroughMicro : attackMicro;
  const selectedComp =
    topo.components.find((c) => c.id === selectedCompId) ??
    topo.components.find((c) => c.id === topo.roles.client) ??
    topo.components[0];

  const payloadSpec = useMemo(() => {
    if (!payloadView) return null;
    const m = phaseMeta[payloadView.phaseIdx];
    const s = phaseSteps[payloadView.phaseIdx];
    if (!m || !s) return null;
    return payloadFor(chain, m, s);
  }, [payloadView, chain, phaseMeta, phaseSteps]);
  const payloadPacketLabel = useMemo(() => {
    if (!payloadView) return undefined;
    const m = phaseMeta[payloadView.phaseIdx];
    const s = phaseSteps[payloadView.phaseIdx];
    if (!m || !s) return undefined;
    const micro = microStepsFor(topo, m, s);
    const pkt = micro[payloadView.packetIdx];
    return pkt ? `packet ${payloadView.packetIdx + 1}: ${pkt.label}` : undefined;
  }, [payloadView, topo, phaseMeta, phaseSteps]);

  const payloadMicroLen = useMemo(() => {
    if (!payloadView) return 0;
    const m = phaseMeta[payloadView.phaseIdx];
    const s = phaseSteps[payloadView.phaseIdx];
    if (!m || !s) return 0;
    return microStepsFor(topo, m, s).length;
  }, [payloadView, topo, phaseMeta, phaseSteps]);

  function navPayload(delta: number) {
    if (!payloadView) return;
    setPayloadView((prev) =>
      prev
        ? { ...prev, packetIdx: Math.min(Math.max(prev.packetIdx + delta, 0), Math.max(0, payloadMicroLen - 1)) }
        : prev
    );
  }

  const showTechnical = audience === "expert" && !presenter;

  const armedCount = chain.defenses.filter((d) => enabledDefenses[d.id]).length;
  const posturePct = Math.round(
    (armedCount / Math.max(1, chain.defenses.length)) * 100
  );
  const cmp = chain.secureComparison;

  const activeDefenseObj =
    blockedAtStepIndex !== null
      ? chain.defenses.find(
          (d) => d.id === phaseSteps[blockedAtStepIndex]?.blockedByDefenseId
        )
      : null;

  function stopNarration() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakLive(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const best = pickBestVoice(window.speechSynthesis.getVoices());
    if (best) utter.voice = best;
    utter.rate = mode === "wave" ? 1.12 : 1.0;
    window.speechSynthesis.speak(utter);
  }

  function toggleNarration() {
    setNarrationOn((prev) => {
      const next = !prev;
      if (!next) {
        stopNarration();
        lastNarratedKeyRef.current = "";
      } else {
        const script = activeDefenseObj
          ? activeDefenseObj.blockedReason
          : `${activeStep.title}. ${activeStep.narration}`;
        speakLive(script);
        lastNarratedKeyRef.current = `${chain.id}-${stepIdx}-${blockedAtStepIndex}-${mode}`;
      }
      return next;
    });
  }

  // Continuous live narration synced simultaneously with Play, Wave Mode, Step, and Shield blocks
  useEffect(() => {
    if (!narrationOn) return;
    const key = `${chain.id}-${stepIdx}-${blockedAtStepIndex}-${mode}`;
    if (lastNarratedKeyRef.current === key) return;
    lastNarratedKeyRef.current = key;
    if (activeDefenseObj) {
      speakLive(activeDefenseObj.blockedReason);
    } else if (mode === "wave" && stepIdx === 0) {
      speakLive(
        `Incoming wave: ${chain.shortTitle}. ${activeStep.narration} Arm the right defense shield before breach!`
      );
    } else {
      speakLive(`${activeStep.title}. ${activeStep.narration}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrationOn, chain.id, stepIdx, blockedAtStepIndex, mode]);

  useEffect(() => {
    return () => stopNarration();
  }, []);

  // Note: victimChoices keys are chain-prefixed phase ids, so choices from a
  // previous chain can never match the current chain's phases.

  function logChoiceEvent(choice: VictimChoice) {
    if (!activeMeta) return;
    void fetch("/api/lab/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chainId: chain.id,
        chainTitle: chain.shortTitle,
        tier: chain.tier,
        outcome: choice.safe ? "choice_safe" : "choice_risky",
        phaseId: activeMeta.id,
        phaseTitle: activeStep.title,
        choiceLabel: choice.label,
      }),
    }).catch(() => {});
  }

  function handleVictimChoice(choice: VictimChoice) {
    if (!activeMeta) return;
    // Phase B: every victim choice persists (Teach + Wave) and feeds analytics XP.
    // In Wave the choice_safe event replaces the old duplicate "blocked" log.
    logChoiceEvent(choice);
    setVictimChoices((prev) => ({ ...prev, [activeMeta.id]: choice }));
    setChoiceHint("");
    setPlaying(false);
    if (choice.safe) {
      pushToast("success", "Safe choice — attack stopped", choice.label);
      if (sfxEnabled) {
        playShieldBlock();
        if (mode === "wave") playVictoryChime();
      }
      if (mode === "wave") {
        setWaveXp((x) => x + 150);
        setStreak((s) => s + 1);
        setWaveFeedback("Safe victim choice! +150 XP • Attack stopped at the human layer.");
      }
    } else {
      pushToast("warning", "Victim complied — attack proceeds", choice.label);
      if (sfxEnabled) playPacketHop();
      if (mode === "wave") {
        setWaveFeedback("Risky victim choice — the attack proceeds. Press Play to continue the chain.");
      }
    }
  }

  function selectChain(id: string) {
    stopNarration();
    setChainId(id);
    setStepIdx(0);
    setWalkthroughOn(false);
    setPlaying(false);
    setEnabledDefenses({});
    setVictimChoices({});
    setChoiceHint("");
    setWaveFeedback("");
    lastSoundStepRef.current = "";
    lastBreachLogRef.current = "";
  }

  function resetAttack() {
    stopNarration();
    setStepIdx(0);
    setPlaying(false);
    setVictimChoices({});
    setChoiceHint("");
    setWaveFeedback("");
    lastSoundStepRef.current = "";
    lastBreachLogRef.current = "";
  }

  function toggleDefense(defId: string) {
    const defObj = chain.defenses.find((d) => d.id === defId);
    if (defObj && !enabledDefenses[defId]) {
      pushToast("info", "Shield armed", defObj.name);
    }
    setEnabledDefenses((prev) => {
      const nextVal = !prev[defId];
      const next = { ...prev, [defId]: nextVal };
      if (nextVal && sfxEnabled) playShieldBlock();
      if (mode === "wave" && nextVal) {
        const matchedDef = chain.defenses.find((d) => d.id === defId);
        if (matchedDef) {
          setPlaying(false);
          setWaveXp((x) => x + 150);
          setStreak((s) => s + 1);
          setWaveFeedback("Shield armed in time! +150 XP • Attack blocked.");
          logWaveOutcome("blocked", matchedDef.name);
          if (sfxEnabled) playVictoryChime();
        }
      }
      return next;
    });
  }

  useEffect(() => {
    if (!playing) return;
    // Victim choice gate: real attacks pause at the human decision point.
    if (pendingChoice) {
      queueMicrotask(() => setPlaying(false));
      return;
    }
    if (blockedAtStepIndex !== null || stepIdx >= phaseSteps.length - 1) {
      queueMicrotask(() => setPlaying(false));
      return;
    }
    const baseMs = phaseMeta[stepIdx]?.durationMs ?? 2600;
    const ms = Math.round((mode === "wave" ? baseMs * 0.8 : baseMs) / speed);
    const id = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(phaseSteps.length - 1, prev + 1));
    }, ms);
    return () => window.clearTimeout(id);
  }, [playing, stepIdx, phaseSteps.length, phaseMeta, pendingChoice, speed, blockedAtStepIndex, mode]);

  useEffect(() => {
    if (!sfxEnabled) return;
    const key = `${chain.id}-${stepIdx}-${blockedAtStepIndex}`;
    if (lastSoundStepRef.current === key) return;
    lastSoundStepRef.current = key;
    if (blockedAtStepIndex === stepIdx) playShieldBlock();
    else if (breached) {
      playBreachAlert();
    } else if (playing) {
      const pattern = phaseMeta[stepIdx]?.packetPattern;
      if (pattern === "push") playPushBuzz();
      else if (pattern === "beacon") playBeaconTick();
      else if (pattern === "exfil") playEncryptTicks();
      else playPacketHop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain.id, stepIdx, blockedAtStepIndex, breached, playing, sfxEnabled]);

  // Phase B: log a teach/wave breach once per run (ref reset on reset/select).
  useEffect(() => {
    if (!breached) return;
    const key = `${chain.id}-breached`;
    if (lastBreachLogRef.current === key) return;
    lastBreachLogRef.current = key;
    void fetch("/api/lab/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chainId: chain.id,
        chainTitle: chain.shortTitle,
        tier: chain.tier,
        outcome: "breached",
      }),
    }).catch(() => {});
    const toastId = window.setTimeout(() => {
      pushToast("error", "Breach — attack completed", `${chain.shortTitle} reached its final phase unblocked.`);
    }, 0);
    return () => window.clearTimeout(toastId);
  }, [breached, chain.id, chain.shortTitle, chain.tier]);

  const blockedToastRef = useRef<string>("");
  useEffect(() => {
    if (blockedAtStepIndex === null || blockedAtStepIndex !== stepIdx) return;
    const key = `${chain.id}-${blockedAtStepIndex}-blocked-toast`;
    if (blockedToastRef.current === key) return;
    blockedToastRef.current = key;
    const id = window.setTimeout(() => {
      pushToast(
        "success",
        "Attack blocked",
        activeDefenseObj ? `Intercepted by ${activeDefenseObj.name}` : "Stopped by the safe victim choice"
      );
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blockedAtStepIndex, stepIdx, chain.id]);

  // Phase D: deep links — /lab?chain=kc-aitm-proxy&phase=5&autoplay=1&view=flow&wave=1&defense=def-fido2
  // Parsed once from window.location (avoids useSearchParams Suspense bailout on this static route).
  useEffect(() => {
    // Apply in a scheduled callback (idempotent setters): syncing from the URL
    // is an external-system update, and this survives StrictMode remounts.
    const id = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const chainObj = KILL_CHAINS.find((c) => c.id === params.get("chain"));
      if (chainObj) {
        setChainId(chainObj.id);
        // Lab chains are level-filtered; a deep link must override the filter
        // or chains outside the current tier would silently fall back.
        setSelectedLevel("all");
        const total = buildPhases(chainObj).steps.length;
        const phaseParam = Number.parseInt(params.get("phase") ?? "", 10);
        if (Number.isFinite(phaseParam)) {
          setStepIdx(Math.min(Math.max(phaseParam, 0), total - 1));
        }
        const defenseParam = params.get("defense");
        if (defenseParam && chainObj.defenses.some((d) => d.id === defenseParam)) {
          setEnabledDefenses({ [defenseParam]: true });
        }
      }
      if (params.get("view") === "flow") setViewMode("flow");
      if (params.get("wave") === "1") {
        setMode("wave");
        setWaveFeedback("WAVE (deep link): arm the right defense / make the safe choice before breach!");
      }
      if (params.get("autoplay") === "1" || params.get("wave") === "1") {
        setPlaying(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase F keyboard shortcuts: Space play/pause, arrows step or packet-nav, 1/2/3 speed.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === " ") {
        e.preventDefault();
        if (pendingChoice) {
          setChoiceHint("Make the victim choice in the scene below first.");
          setPlaying(false);
          return;
        }
        setPlaying((p) => !p);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (payloadView) navPayload(1);
        else if (!pendingChoice) {
          setPlaying(false);
          setStepIdx((p) => Math.min(phaseSteps.length - 1, p + 1));
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (payloadView) navPayload(-1);
        else {
          setPlaying(false);
          setStepIdx((p) => Math.max(0, p - 1));
        }
      } else if (e.key === "1") setSpeed(0.5);
      else if (e.key === "2") setSpeed(1);
      else if (e.key === "3") setSpeed(2);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingChoice, payloadView, payloadMicroLen, phaseSteps.length]);

  function launchRandomWave() {
    const pool = visibleChains.length > 0 ? visibleChains : KILL_CHAINS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    stopNarration();
    setMode("wave");
    setChainId(pick.id);
    setEnabledDefenses({});
    setStepIdx(0);
    setInspectorTab("packet");
    setWaveFeedback(`WAVE: Arm Defense Shield before ${pick.shortTitle} breaches!`);
    setPlaying(true);
  }

  return (
    <div className="space-y-3.5">
      {/* SINGLE COMPACT COMMAND TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value as "all" | AttackCategory);
              setSelectedSubcategory("all");
              setStepIdx(0);
              setPlaying(false);
              setEnabledDefenses({});
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs font-medium text-cyan-300"
          >
            <option value="all">All Categories</option>
            {ATTACK_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subcategory"
            value={selectedSubcategory}
            onChange={(e) => {
              setSelectedSubcategory(e.target.value);
              setStepIdx(0);
              setPlaying(false);
              setEnabledDefenses({});
            }}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs font-medium text-slate-200 max-w-[165px]"
          >
            <option value="all">All Subcategories</option>
            {availableSubcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by level"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value as LevelFilter)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs font-medium text-slate-300"
          >
            <option value="all">All Levels</option>
            {LEVELS.map((l) => (
              <option key={l.tier} value={l.tier}>
                {l.shortLabel}
              </option>
            ))}
          </select>

          <select
            aria-label="Select kill-chain scenario"
            value={chain.id}
            onChange={(e) => selectChain(e.target.value)}
            className="rounded-lg border border-emerald-500/40 bg-slate-950 px-2 py-1.5 text-xs font-semibold text-emerald-300 max-w-[185px]"
          >
            {visibleChains.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTitle}
              </option>
            ))}
          </select>

          <div className="h-5 w-px bg-slate-800 hidden sm:block" />

          {/* Compact Playback */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((p) => Math.max(0, p - 1));
              }}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Step Back"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingChoice) {
                  setChoiceHint(
                    "Make the victim choice in the scene below first — that decision is where real attacks succeed or fail."
                  );
                  setPlaying(false);
                  return;
                }
                if (stepIdx >= phaseSteps.length - 1 || blockedAtStepIndex !== null) {
                  setStepIdx(0);
                  setVictimChoices({});
                }
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {stepIdx >= phaseSteps.length - 1 ? "Replay" : "Play"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingChoice) {
                  setChoiceHint(
                    "Make the victim choice in the scene below first — that decision is where real attacks succeed or fail."
                  );
                  return;
                }
                setPlaying(false);
                setStepIdx((p) => Math.min(phaseSteps.length - 1, p + 1));
              }}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Step Forward"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetAttack}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Reset"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-1 text-[11px] font-mono">
            {([0.5, 1, 2] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`px-1.5 py-1 rounded cursor-pointer ${
                  speed === sp
                    ? "bg-cyan-600 text-white"
                    : "bg-slate-950 text-slate-400 hover:text-slate-200"
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 mr-1" role="group" aria-label="Lab view">
            <button
              type="button"
              aria-pressed={viewMode === "architecture"}
              onClick={() => setViewMode("architecture")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                viewMode === "architecture" ? "bg-cyan-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
              }`}
              title="Living architecture: user, servers, attacker machines"
            >
              <Network className="h-3.5 w-3.5" /> Architecture
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "flow"}
              onClick={() => setViewMode("flow")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                viewMode === "flow" ? "bg-cyan-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
              }`}
              title="Classic linear attack-flow diagram"
            >
              <Workflow className="h-3.5 w-3.5" /> Flow
            </button>
          </div>
          <div className="flex items-center gap-1 mr-1" role="group" aria-label="Audience mode">
            <button
              type="button"
              aria-pressed={audience === "simple"}
              onClick={() => setAudience("simple")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                audience === "simple" ? "bg-emerald-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
              }`}
              title="Simple mode: plain language, captions and glossary first"
            >
              <GraduationCap className="h-3.5 w-3.5" /> Simple
            </button>
            <button
              type="button"
              aria-pressed={audience === "expert"}
              onClick={() => setAudience("expert")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                audience === "expert" ? "bg-violet-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
              }`}
              title="Expert mode: terminal, packet inspector and SOC console"
            >
              <Cpu className="h-3.5 w-3.5" /> Expert
            </button>
            <button
              type="button"
              aria-pressed={presenter}
              onClick={() => setPresenter((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                presenter ? "bg-amber-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
              }`}
              title="Presenter mode: big fixed captions, panels hidden. Keys: Space play/pause, arrows step, 1/2/3 speed"
            >
              <Projector className="h-3.5 w-3.5" /> Present
            </button>
          </div>
          <button
            type="button"
            onClick={launchRandomWave}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === "wave"
                ? "bg-rose-600 text-white"
                : "bg-slate-800 hover:bg-rose-600/80 text-slate-200"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            Wave Mode
          </button>
          <button
            type="button"
            onClick={toggleNarration}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer border ${
              narrationOn
                ? "bg-cyan-600 border-cyan-500 text-white"
                : "bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-500/60"
            }`}
            title="Live continuous narration synced with Play & Wave Mode"
          >
            <AudioLines className="h-3.5 w-3.5" />
            {narrationOn ? "Narration: ON" : "Narrate"}
          </button>
          <button
            type="button"
            onClick={() => setSfxEnabled((v) => !v)}
            className="p-1.5 rounded-md bg-slate-950 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            title={sfxEnabled ? "Mute sound FX" : "Enable sound FX"}
          >
            {sfxEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            )}
          </button>
        </div>
      </div>

      {/* Wave Mode Status Strip (only visible when active) */}
      {mode === "wave" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-950/25 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-amber-200 font-medium">
            <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
            <span>{waveFeedback}</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-slate-200">
            <span className="text-emerald-300 font-semibold">{waveXp} XP</span>
            <span>Streak: {streak}</span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
              {getDefenderRank(waveXp)}
            </span>
            <button
              type="button"
              onClick={launchRandomWave}
              className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
            >
              Next Wave
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("teach");
                setPlaying(false);
              }}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      )}

      {/* MITRE PHASE TIMELINE */}
      <PhaseTimeline
        steps={phaseSteps}
        meta={phaseMeta}
        currentIndex={stepIdx}
        blockedIndex={blockedAtStepIndex}
        onSelect={(idx) => {
          setPlaying(false);
          setStepIdx(idx);
        }}
      />

      {audience === "simple" && !presenter && (
        <>
          <CaptionBar meta={activeMeta} step={activeStep} />
          {(TERMS_BY_PATTERN[activeMeta.packetPattern] ?? []).length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Words to know:</span>
              {(TERMS_BY_PATTERN[activeMeta.packetPattern] ?? []).map((tid) => {
                const term = GLOSSARY[tid];
                if (!term) return null;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setGlossaryTermId(tid)}
                    className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    {term.label}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* PHASE C: living architecture (default) or classic flow diagram */}
      {viewMode === "architecture" ? (
        <div key={phaseKey} className="space-y-4 animate-fade-up">
          <ArchitectureCanvas
            topo={topo}
            title={chain.title}
            micro={canvasMicro}
            packetIdx={effectivePacketIdx}
            selectedId={selectedComp.id}
            enabledDefenses={enabledDefenses}
            blocked={blockedAtStepIndex === stepIdx}
            breached={breached}
            playing={playing}
            walkthroughActive={walkthroughOn}
            onToggleWalkthrough={() => {
              setWalkthroughOn((v) => !v);
              setPacketSync({ key: "", idx: -1 });
              setPlaying(true);
            }}
            mitreSummary={chain.mitreSummary}
            onSelect={(id) => {
              setSelectedCompId(id);
              const c = topo.components.find((x) => x.id === id);
              if (c?.defenseId) toggleDefense(c.defenseId);
            }}
            onInspectPacket={
              walkthroughOn
                ? undefined
                : () => setPayloadView({ phaseIdx: stepIdx, packetIdx: Math.max(0, effectivePacketIdx) })
            }
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <PacketJourney
                key={syncKey}
                attackSteps={attackMicro}
                normalSteps={normalMicro}
                phaseKey={syncKey}
                frozen={!walkthroughOn && (pendingChoice !== null || blockedAtStepIndex === stepIdx)}
                playing={playing}
                speed={speed}
                onStepChange={handlePacketStep}
                onInspectPacket={
                  walkthroughOn
                    ? undefined
                    : (idx) => setPayloadView({ phaseIdx: stepIdx, packetIdx: idx })
                }
                override={
                  walkthroughOn
                    ? {
                        label: chain.shortTitle,
                        steps: walkthroughMicro,
                        onExit: () => {
                          setWalkthroughOn(false);
                          setPacketSync({ key: "", idx: -1 });
                        },
                      }
                    : null
                }
              />
            </div>
            <div className="lg:col-span-5">
              <ComponentInspector comp={selectedComp} />
            </div>
          </div>
        </div>
      ) : (
        <AttackFlowCanvas
          chain={displayChain}
          currentStepIndex={stepIdx}
          enabledDefenses={enabledDefenses}
          blockedAtStepIndex={blockedAtStepIndex}
          breached={breached}
          packetPattern={activeMeta?.packetPattern}
          playing={playing}
          onToggleDefense={toggleDefense}
          onSelectStep={(idx) => {
            setPlaying(false);
            setStepIdx(idx);
          }}
        />
      )}

      {choiceHint && (
        <p className="rounded-lg border border-amber-500/50 bg-amber-950/25 px-3.5 py-2 text-xs text-amber-100">
          {choiceHint}
        </p>
      )}

      {/* VICTIM DEVICE SCENE (+ terminal in Expert, synced per phase) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={showTechnical ? "lg:col-span-7" : "lg:col-span-12"}>
          <VictimScene
            meta={activeMeta}
            step={activeStep}
            chosen={victimChoices[activeMeta.id] ?? null}
            onChoice={handleVictimChoice}
            playing={playing}
          />
        </div>
        {showTechnical && (
          <div className="lg:col-span-5">
            <AttackerTerminal
              key={`${chain.id}-${stepIdx}`}
              lines={activeMeta.terminalLines}
              speed={speed}
              playing={playing}
              tools={activeMeta.tools}
            />
          </div>
        )}
      </div>

      {showTechnical && (
        <>
          <PacketInspectorDrawer
            chain={chain}
            steps={phaseSteps}
            meta={phaseMeta}
            currentIndex={stepIdx}
          />

          <SocConsole
            steps={phaseSteps}
            meta={phaseMeta}
            currentIndex={stepIdx}
            blockedIndex={blockedAtStepIndex}
            blockedReason={
              blockedAtStepIndex !== null
                ? (activeDefenseObj?.name ??
                  victimChoices[phaseMeta[blockedAtStepIndex]?.id ?? ""]?.label ??
                  null)
                : null
            }
            onSelect={(idx) => {
              setPlaying(false);
              setStepIdx(idx);
            }}
          />
        </>
      )}

      {/* ABOVE-THE-FOLD SPLIT CONSOLE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: Timeline + Defense Shields + Posture Meter */}
        <aside className="lg:col-span-4 space-y-3">
          {/* Shield & Posture Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3 text-[11px] font-mono">
              <span className="text-slate-400">Security Posture</span>
              <span
                className={
                  posturePct === 100
                    ? "text-emerald-300 font-bold"
                    : "text-rose-300 font-bold"
                }
              >
                {posturePct}% {posturePct === 100 ? "HARDENED" : "VULNERABLE"}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  posturePct === 100 ? "bg-emerald-500" : "bg-rose-500"
                }`}
                style={{ width: `${Math.max(8, posturePct)}%` }}
              />
            </div>

            {chain.defenses.map((def) => {
              const on = Boolean(enabledDefenses[def.id]);
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => toggleDefense(def.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    on
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                      : "bg-slate-950 border-slate-700 text-slate-300 hover:border-emerald-500/60"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    {on ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldOff className="h-4 w-4 text-slate-500 shrink-0" />
                    )}
                    <span className="truncate">{def.name}</span>
                  </span>
                  <span className="font-mono text-[10px] shrink-0">
                    {on ? "ON" : "OFF"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clickable Phase Timeline */}
          <div className="space-y-1.5">
            {phaseSteps.map((s, idx) => {
              const isActive = idx === stepIdx;
              const isBlocked = blockedAtStepIndex === idx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx(idx);
                    setInspectorTab("packet");
                  }}
                  className={`w-full text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                    isBlocked
                      ? "border-emerald-500/70 bg-emerald-950/30"
                      : isActive
                        ? "border-cyan-500/70 bg-slate-900"
                        : "border-slate-800 bg-slate-900/40 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-0.5">
                    <span className="text-cyan-300">{s.protocol}</span>
                    <span className="text-slate-500">
                      {isBlocked
                        ? "BLOCKED"
                        : phaseMeta[idx]?.victimChoices && !victimChoices[phaseMeta[idx].id]
                          ? "YOUR MOVE"
                          : s.mitreId || phaseMeta[idx]?.tactic || `Phase ${idx + 1}`}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-100 leading-snug">
                    {s.title}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: Tabbed Inspector (Packet / Artifact | Secure vs. Insecure | Config Diff) */}
        <section className="lg:col-span-8 rounded-xl border border-slate-800 bg-slate-900/80 overflow-hidden flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-800 bg-slate-950/70">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setInspectorTab("packet")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  inspectorTab === "packet"
                    ? "bg-cyan-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                Packet &amp; Artifact
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab("guide")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  inspectorTab === "guide"
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Attack Guide
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab("compare")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  inspectorTab === "compare"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Secure vs. Insecure
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab("diff")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  inspectorTab === "diff"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                Config Diff (- / +)
              </button>
            </div>
            <span className="hidden sm:inline text-[10px] font-mono text-slate-400">
              {tel.impact}
            </span>
          </div>

          <div className="p-4 space-y-3.5 flex-1">
            {inspectorTab === "packet" && (
              <>
                {activeDefenseObj ? (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3.5 space-y-1">
                    <p className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4" />
                      Intercepted by {activeDefenseObj.name}
                    </p>
                    <p className="text-xs text-emerald-100 leading-relaxed">
                      {activeDefenseObj.blockedReason}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeStep.narration}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-cyan-300">
                    SRC: {tel.src}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                    DST: {tel.dst}:{tel.port}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                    {tel.tls}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300">
                    SIZE: {tel.bytes}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    {activeStep.artifactTitle}
                  </p>
                  <pre className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                    {activeStep.artifactBody}
                  </pre>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setPayloadView({ phaseIdx: stepIdx, packetIdx: Math.max(0, effectivePacketIdx) })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                >
                  <ScanSearch className="h-3.5 w-3.5" />
                  Inspect payload contents (X-Ray)
                </button>

                <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 px-3 py-2.5 text-xs text-cyan-100">
                  <strong className="text-cyan-300">How to Stop It:</strong>{" "}
                  {activeStep.howToPrevent}
                </div>

                <div className="rounded-lg border border-violet-500/30 bg-violet-950/20 px-3 py-2.5 text-xs text-violet-100">
                  <strong className="text-violet-300">Earliest Realistic Detection ({activeMeta.tactic}):</strong>{" "}
                  {activeMeta.detectionOpportunity}
                </div>
              </>
            )}

            {inspectorTab === "guide" && chain.guide && (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-violet-400 font-semibold">
                    How This Attack Works
                  </span>
                  <p className="text-slate-200 leading-relaxed">
                    {chain.guide.howItWorks}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-mono uppercase text-slate-400 self-center pr-1">
                    Types:
                  </span>
                  {chain.guide.types.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-200 text-[11px]"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/15 p-3 space-y-1.5">
                    <span className="text-[10px] font-mono uppercase text-rose-400 font-bold">
                      How Hackers Perform It
                    </span>
                    <ol className="space-y-1 text-slate-300 list-decimal list-inside">
                      {chain.guide.attackerSteps.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/15 p-3 space-y-1.5">
                    <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                      How to Stay Safe
                    </span>
                    <ul className="space-y-1 text-slate-300">
                      {chain.guide.staySafe.map((tip, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {inspectorTab === "compare" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-rose-500/35 bg-rose-950/15 p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                    <div>
                      <span className="block text-[10px] font-mono font-bold uppercase text-rose-400">
                        Insecure / Vulnerable
                      </span>
                      <h3 className="text-xs font-semibold text-slate-100">
                        {cmp.insecureHeadline}
                      </h3>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {cmp.insecureFactors.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="block text-[10px] font-mono font-bold uppercase text-emerald-400">
                        Secure / Hardened
                      </span>
                      <h3 className="text-xs font-semibold text-slate-100">
                        {cmp.secureHeadline}
                      </h3>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {cmp.secureFactors.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {inspectorTab === "diff" && (
              <div className="space-y-3">
                <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                  {cmp.diffTitle}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="space-y-1">
                    <span className="text-[10px] text-rose-400 font-semibold">
                      - VULNERABLE CONFIG
                    </span>
                    <pre className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-3 text-rose-200 overflow-x-auto whitespace-pre-wrap">
                      {cmp.insecureConfig}
                    </pre>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-emerald-400 font-semibold">
                      + HARDENED CONFIG
                    </span>
                    <pre className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-emerald-200 overflow-x-auto whitespace-pre-wrap">
                      {cmp.secureConfig}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {payloadView && payloadSpec && phaseMeta[payloadView.phaseIdx] && phaseSteps[payloadView.phaseIdx] && (
        <PayloadInspector
          spec={payloadSpec}
          meta={phaseMeta[payloadView.phaseIdx]}
          step={phaseSteps[payloadView.phaseIdx]}
          packetLabel={payloadPacketLabel}
          onClose={() => setPayloadView(null)}
          onPrevPacket={() => navPayload(-1)}
          onNextPacket={() => navPayload(1)}
          hasPrev={payloadView.packetIdx > 0}
          hasNext={payloadView.packetIdx < payloadMicroLen - 1}
        />
      )}

      {presenter && <CaptionBar meta={activeMeta} step={activeStep} fixed />}

      {glossaryTermId && GLOSSARY[glossaryTermId] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-label={`Glossary: ${GLOSSARY[glossaryTermId].label}`}>
          <button
            type="button"
            aria-label="Close glossary"
            onClick={() => setGlossaryTermId(null)}
            className="absolute inset-0 bg-black/60 cursor-pointer"
          />
          <div className="relative w-full max-w-md rounded-2xl border border-cyan-500/40 bg-slate-950 p-5 space-y-2.5 shadow-2xl animate-fade-up">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cyan-300" />
              <h3 className="text-sm font-bold text-slate-50">{GLOSSARY[glossaryTermId].label}</h3>
              <button
                type="button"
                onClick={() => setGlossaryTermId(null)}
                aria-label="Close"
                className="ml-auto p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[13px] font-medium text-cyan-100 leading-relaxed">{GLOSSARY[glossaryTermId].short}</p>
            <p className="text-[12px] text-slate-400 leading-relaxed">{GLOSSARY[glossaryTermId].detail}</p>
          </div>
        </div>
      )}

      <div className="fixed top-16 right-3 z-50 space-y-2 w-full max-w-xs pointer-events-none print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-xl border px-3.5 py-2.5 shadow-xl animate-toast-in ${
              t.kind === "success"
                ? "border-emerald-500/50 bg-emerald-950/95 text-emerald-100"
                : t.kind === "warning"
                  ? "border-amber-500/50 bg-amber-950/95 text-amber-100"
                  : t.kind === "error"
                    ? "border-rose-500/50 bg-rose-950/95 text-rose-100"
                    : "border-cyan-500/50 bg-cyan-950/95 text-cyan-100"
            }`}
          >
            <p className="text-[11.5px] font-bold">{t.title}</p>
            <p className="text-[10.5px] opacity-85 leading-snug">{t.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

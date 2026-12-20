"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mail,
  MessageSquare,
  Globe,
  Flag,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Paperclip,
  ExternalLink,
  Lock,
  ArrowRight,
  Info,
  Eye,
  ScanSearch,
} from "lucide-react";
import { LevelSelectorBar, LevelBadge } from "@/components/LevelSelectorBar";
import { useLevel } from "@/components/LevelContext";
import { VoiceControlBar } from "@/components/VoiceControlBar";
import type { VoiceCommand } from "@/lib/voice";
import type {
  ChannelType,
  ChatPayload,
  EmailPayload,
  RedFlag,
  UrlPayload,
} from "@/lib/types";
import { VictimScene } from "@/components/VictimScene";
import { PayloadInspector } from "@/components/PayloadInspector";
import { payloadForScenario } from "@/lib/payloads";
import type { PacketStep } from "@/lib/killchains";
import type { PhaseMeta } from "@/lib/phases";

interface ScenarioItem {
  id: string;
  slug: string;
  title: string;
  channel: ChannelType;
  difficulty: "easy" | "medium" | "hard";
  difficultyTier: string;
  educationLevel: string;
  category: string;
  isPhish: boolean;
  payload: EmailPayload | ChatPayload | UrlPayload;
  redFlags: RedFlag[];
  userResult: { action: string; isCorrect: boolean | null } | null;
}

function buildNarrationScript(
  scenario: ScenarioItem | null,
  debrief: DebriefResult | null
): string {
  if (!scenario) return "";
  if (debrief) {
    const verdict = debrief.isCorrect
      ? "Correct assessment!"
      : "That was a risky action or misclassification.";
    const truth = debrief.isPhish
      ? "This scenario is malicious phishing."
      : "This scenario is legitimate.";
    const flags = debrief.redFlags
      .map((f) => `${f.indicator}. ${f.explanation}`)
      .join(" ");
    return `${verdict} ${truth} ${flags}`;
  }
  if (scenario.channel === "email") {
    const p = scenario.payload as EmailPayload;
    return `Email scenario: ${scenario.title}. From ${p.senderName}, address ${p.senderEmail}. Subject: ${p.subject}. Message: ${p.bodyHtml}`;
  }
  if (scenario.channel === "chat") {
    const p = scenario.payload as ChatPayload;
    const msgs = p.messages.map((m) => m.text).join(" ");
    return `${p.platform} message from ${p.senderName}, handle ${p.senderHandle}. ${msgs}`;
  }
  const p = scenario.payload as UrlPayload;
  return `URL inspection scenario: ${scenario.title}. Claimed link ${p.displayUrl}. Actual destination ${p.actualUrl}. ${p.bodySummary}`;
}

/**
 * Phase B: build a preview-only synthetic step/meta from the scenario payload
 * so the Attack Lab's VictimScene can show "what happens if you click/comply"
 * inside the quiz simulator. No choice buttons (victimChoices undefined) —
 * the quiz decision (Report Phish / Mark Safe) stays the assessed action.
 */
function buildPreview(active: ScenarioItem): { meta: PhaseMeta; step: PacketStep } {
  const baseMeta: PhaseMeta = {
    id: `sim-preview-${active.id}`,
    tactic: "If you click / comply…",
    scene: "email",
    terminalLines: [],
    dwellLabel: "Consequence preview — not scored",
    detectionOpportunity: active.redFlags[0]?.explanation ?? "",
    packetPattern: "http",
    durationMs: 0,
  };
  const baseStep: PacketStep = {
    id: `sim-preview-${active.id}`,
    from: "victim",
    to: "attacker",
    packetLabel: "CONSEQUENCE",
    protocol: "HTTPS",
    color: "amber",
    title: active.title,
    narration: "",
    artifactTitle: active.title,
    artifactBody: "",
    howToPrevent: active.redFlags[0]?.explanation ?? "",
  };

  if (active.channel === "email") {
    const p = active.payload as EmailPayload;
    const links = (p.links ?? []).map((l) => `${l.label} -> ${l.href}`).join("\n");
    return {
      meta: { ...baseMeta, scene: "email" },
      step: {
        ...baseStep,
        protocol: "SMTP",
        artifactTitle: p.subject,
        artifactBody: [
          `FROM: ${p.senderName} <${p.senderEmail}>`,
          p.replyTo ? `REPLY-TO: ${p.replyTo}` : "",
          `SPF ${p.headers.spf} • DKIM ${p.headers.dkim} • DMARC ${p.headers.dmarc}`,
          links ? `REAL DESTINATIONS:\n${links}` : "",
          p.bodyHtml,
        ]
          .filter(Boolean)
          .join("\n"),
        narration:
          "This is the victim-side view: the button in this email is what a click would actually open. Inspect where it really goes before deciding.",
      },
    };
  }
  if (active.channel === "chat") {
    const p = active.payload as ChatPayload;
    const msgs = p.messages.map((m) => m.text);
    return {
      meta: { ...baseMeta, scene: "game-chat" },
      step: {
        ...baseStep,
        protocol: "SMS/DM",
        artifactTitle: `${p.platform} DM — ${p.senderHandle}`,
        artifactBody: [
          `FROM: ${p.senderName} (${p.senderHandle})${p.isExternalBadge ? " [EXTERNAL]" : ""}`,
          ...msgs,
        ].join("\n"),
        narration:
          "Complying with this message is the 'click' in chat scenarios. Check the sender handle, external badge and urgency before you act.",
      },
    };
  }
  const p = active.payload as UrlPayload;
  const isWifi = /wi-?fi/i.test(`${p.pageTitle} ${p.bodySummary}`);
  return {
    meta: { ...baseMeta, scene: isWifi ? "wifi-portal" : "browser-idp" },
    step: {
      ...baseStep,
      protocol: "HTTPS",
      artifactTitle: p.pageTitle,
      artifactBody: [
        `CLAIMED: ${p.displayUrl}`,
        `ACTUAL: ${p.actualUrl}`,
        `TLS: ${p.sslIssuer}`,
        p.punycodeWarning ?? "",
        p.bodySummary,
      ]
        .filter(Boolean)
        .join("\n"),
      narration:
        "This is the destination behind the link — the page a click would actually load, with its real URL and certificate.",
    },
  };
}

interface DebriefResult {
  action: string;
  isCorrect: boolean | null;
  isPhish: boolean;
  redFlags: RedFlag[];
}

function currentEpochMs(): number {
  return Date.now();
}

export default function SimulatorPage() {
  const { selectedLevel } = useLevel();
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [filter, setFilter] = useState<"all" | ChannelType>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showHeaders, setShowHeaders] = useState(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const [credModalOpen, setCredModalOpen] = useState(false);
  const [credUsername, setCredUsername] = useState("");
  const [credPassword, setCredPassword] = useState("");
  const [debrief, setDebrief] = useState<DebriefResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [payloadOpen, setPayloadOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    let mounted = true;
    fetch("/api/scenarios", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted) return;
        if (data?.scenarios) {
          setScenarios(data.scenarios);
          if (data.scenarios.length > 0) {
            setSelectedId(data.scenarios[0].id);
          }
        }
        startTimeRef.current = Date.now();
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = scenarios.filter((s) => {
    const matchesChannel = filter === "all" || s.channel === filter;
    const matchesLevel =
      selectedLevel === "all" || s.difficultyTier === selectedLevel;
    return matchesChannel && matchesLevel;
  });
  const active =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const preview = active ? buildPreview(active) : null;

  function selectScenario(id: string) {
    setSelectedId(id);
    setShowHeaders(false);
    setHoveredLink(null);
    setDebrief(null);
    setCredModalOpen(false);
    setCredUsername("");
    setCredPassword("");
    setShowPreview(false);
    setPayloadOpen(false);
    startTimeRef.current = currentEpochMs();
  }

  async function recordAction(
    action:
      | "reported_phish"
      | "marked_safe"
      | "clicked_link"
      | "submitted_credentials",
    metadata?: { fieldsTouched?: string[]; note?: string }
  ) {
    if (!active) return;
    const responseTimeMs = Math.max(
      0,
      currentEpochMs() - startTimeRef.current
    );
    const res = await fetch("/api/simulations/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenarioId: active.id,
        action,
        responseTimeMs,
        metadata,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setDebrief(data);
      setCredModalOpen(false);
      setScenarios((prev) =>
        prev.map((s) =>
          s.id === active.id
            ? {
                ...s,
                userResult: { action, isCorrect: data.isCorrect },
              }
            : s
        )
      );
    }
  }

  function nextScenario() {
    if (!active || filtered.length === 0) return;
    const idx = filtered.findIndex((s) => s.id === active.id);
    const next = filtered[(idx + 1) % filtered.length];
    if (next) selectScenario(next.id);
  }

  function handleVoiceCommand(cmd: VoiceCommand) {
    if (cmd === "report_phish") void recordAction("reported_phish");
    else if (cmd === "mark_safe") void recordAction("marked_safe");
    else if (cmd === "toggle_headers") setShowHeaders((v) => !v);
    else if (cmd === "next_scenario") nextScenario();
  }

  const narrationText = buildNarrationScript(active, debrief);

  const channelIcon = (ch: ChannelType) => {
    if (ch === "email") return <Mail className="h-4 w-4 text-emerald-400" />;
    if (ch === "chat")
      return <MessageSquare className="h-4 w-4 text-cyan-400" />;
    return <Globe className="h-4 w-4 text-amber-400" />;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">
            Interactive Awareness Simulator
          </h1>
          <p className="text-sm text-slate-400">
            Inspect headers, links, and pretexts—or use voice narration &amp;
            hands-free commands.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
          {(["all", "email", "chat", "url"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer transition-colors ${
                filter === tab
                  ? "bg-emerald-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab === "url" ? "URL / Browser" : tab}
            </button>
          ))}
        </div>
      </div>

      <LevelSelectorBar />

      <VoiceControlBar
        narrationText={narrationText}
        onCommand={handleVoiceCommand}
        autoNarrateKey={active ? `${active.id}-${debrief ? "debrief" : "scn"}` : undefined}
      />

      {loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-400 text-sm">
          Loading simulation scenarios...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Scenario Sidebar */}
          <aside className="lg:col-span-4 space-y-2">
            {filtered.map((s) => {
              const isSelected = active?.id === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => selectScenario(s.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? "border-emerald-500/60 bg-slate-900"
                      : "border-slate-800 bg-slate-900/40 hover:bg-slate-900/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {channelIcon(s.channel)}
                      <span className="text-sm font-semibold text-slate-100">
                        {s.title}
                      </span>
                    </div>
                    {s.userResult && (
                      <span
                        className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          s.userResult.isCorrect
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {s.userResult.isCorrect ? "Passed" : "Missed"}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-slate-400">
                    <LevelBadge tier={s.difficultyTier} />
                    <span className="uppercase tracking-wider">{s.channel}</span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Main Interactive Client */}
          <section className="lg:col-span-8 space-y-4">
            {active && (
              <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
                {/* Action Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-950/70 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {channelIcon(active.channel)}
                    <span className="font-medium text-slate-200">
                      {active.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showPreview}
                      onClick={() => setShowPreview((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                        showPreview
                          ? "bg-amber-600 border-amber-500 text-white"
                          : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview Consequence
                    </button>
                    <button
                      onClick={() => recordAction("reported_phish")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report Phish
                    </button>
                    <button
                      onClick={() => recordAction("marked_safe")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-strong text-xs font-semibold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Safe
                    </button>
                  </div>
                </div>

                {/* EMAIL CHANNEL */}
                {active.channel === "email" && (
                  <EmailViewer
                    payload={active.payload as EmailPayload}
                    showHeaders={showHeaders}
                    onToggleHeaders={() => setShowHeaders((v) => !v)}
                    hoveredLink={hoveredLink}
                    onHoverLink={setHoveredLink}
                    onClickLink={(isCred) => {
                      if (isCred) {
                        setCredModalOpen(true);
                      } else {
                        recordAction("clicked_link", {
                          note: "Clicked non-credential link",
                        });
                      }
                    }}
                  />
                )}

                {/* CHAT CHANNEL */}
                {active.channel === "chat" && (
                  <ChatViewer
                    payload={active.payload as ChatPayload}
                    onTriggerAction={() =>
                      recordAction("clicked_link", {
                        note: "Complied with chat pretext",
                      })
                    }
                  />
                )}

                {/* URL / BROWSER CHANNEL */}
                {active.channel === "url" && (
                  <UrlViewer
                    payload={active.payload as UrlPayload}
                    onOpenCredentialPrompt={() => setCredModalOpen(true)}
                  />
                )}

                {/* PHASE B: consequence preview reusing the Attack Lab victim scene */}
                {showPreview && preview && (
                  <div className="border-t border-slate-800 p-4 space-y-2 bg-slate-950/40">
                    <p className="text-[11px] text-slate-400">
                      <strong className="text-amber-300">Consequence preview (not scored):</strong>{" "}
                      this is the victim-side destination behind this scenario. Now decide:
                      Report Phish or Mark Safe.
                    </p>
                    <VictimScene meta={preview.meta} step={preview.step} chosen={null} onChoice={() => {}} />
                  </div>
                )}
              </div>
            )}

            {/* Post-Action Debrief */}
            {debrief && (
              <div
                className={`rounded-xl border p-5 space-y-4 ${
                  debrief.isCorrect
                    ? "border-emerald-500/50 bg-emerald-950/20"
                    : "border-rose-500/50 bg-rose-950/20"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {debrief.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-rose-400" />
                    )}
                    <div>
                      <h3 className="font-semibold text-slate-100">
                        {debrief.isCorrect
                          ? "Correct Assessment!"
                          : "Risky Action / Misclassification"}
                      </h3>
                      <p className="text-xs text-slate-300">
                        This scenario is{" "}
                        <strong className="uppercase">
                          {debrief.isPhish ? "Malicious (Phish)" : "Legitimate"}
                        </strong>{" "}
                        • Recorded action:{" "}
                        <code className="text-xs bg-slate-900 px-1.5 py-0.5 rounded">
                          {debrief.action}
                        </code>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPayloadOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      <ScanSearch className="h-3.5 w-3.5" />
                      View Payload X-Ray
                    </button>
                    <button
                      onClick={nextScenario}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
                    >
                      Next Scenario
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Forensic Indicators &amp; Debrief
                  </p>
                  {debrief.redFlags.map((flag, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-sm"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            flag.severity === "high"
                              ? "bg-rose-500/20 text-rose-300"
                              : flag.severity === "medium"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {flag.severity}
                        </span>
                        <span className="font-medium text-slate-100">
                          {flag.indicator}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {flag.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Safe Metadata-Only Credential Capture Modal */}
      {credModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-medium bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Simulated Landing Page (Safe Mode): Never enter real passwords.
                Only metadata (fields touched) is logged.
              </span>
            </div>

            <h3 className="text-lg font-semibold text-slate-100">
              Account Verification Required
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fieldsTouched = [];
                if (credUsername) fieldsTouched.push("username");
                if (credPassword) fieldsTouched.push("password");
                recordAction("submitted_credentials", { fieldsTouched });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Work Email / Username
                </label>
                <input
                  type="text"
                  value={credUsername}
                  onChange={(e) => setCredUsername(e.target.value)}
                  placeholder="test.user@company.local"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Password (Demo Only)
                </label>
                <input
                  type="password"
                  value={credPassword}
                  onChange={(e) => setCredPassword(e.target.value)}
                  placeholder="demo-password"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCredModalOpen(false)}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 cursor-pointer"
                >
                  Close &amp; Inspect Instead
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-strong text-xs font-semibold text-white cursor-pointer"
                >
                  Sign In (Simulated)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payloadOpen && active && preview && (
        <PayloadInspector
          spec={payloadForScenario({
            title: active.title,
            channel: active.channel,
            isPhish: active.isPhish,
            payload: active.payload,
            redFlags: active.redFlags,
          })}
          meta={preview.meta}
          step={preview.step}
          onClose={() => setPayloadOpen(false)}
        />
      )}
    </div>
  );
}

function EmailViewer({
  payload,
  showHeaders,
  onToggleHeaders,
  hoveredLink,
  onHoverLink,
  onClickLink,
}: {
  payload: EmailPayload;
  showHeaders: boolean;
  onToggleHeaders: () => void;
  hoveredLink: string | null;
  onHoverLink: (href: string | null) => void;
  onClickLink: (isCredentialForm: boolean) => void;
}) {
  return (
    <div className="p-5 space-y-4">
      <div className="space-y-2 border-b border-slate-800 pb-4">
        <h2 className="text-lg font-semibold text-slate-100">
          {payload.subject}
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div>
            <span className="text-slate-200 font-medium">
              {payload.senderName}
            </span>{" "}
            <span className="font-mono text-slate-400">
              &lt;{payload.senderEmail}&gt;
            </span>
            {payload.replyTo && payload.replyTo !== payload.senderEmail && (
              <span className="ml-2 text-amber-300 font-mono">
                Reply-To: {payload.replyTo}
              </span>
            )}
          </div>
          <span>{payload.receivedAt}</span>
        </div>

        <button
          onClick={onToggleHeaders}
          className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer pt-1"
        >
          {showHeaders ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          {showHeaders
            ? "Hide Raw Auth Headers"
            : "Inspect Raw Headers (SPF / DKIM / DMARC)"}
        </button>

        {showHeaders && (
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-xs space-y-1 text-slate-300">
            <div>
              SPF:{" "}
              <span
                className={
                  payload.headers.spf === "pass"
                    ? "text-emerald-400"
                    : "text-rose-400"
                }
              >
                {payload.headers.spf}
              </span>{" "}
              | DKIM:{" "}
              <span
                className={
                  payload.headers.dkim === "pass"
                    ? "text-emerald-400"
                    : "text-rose-400"
                }
              >
                {payload.headers.dkim}
              </span>{" "}
              | DMARC:{" "}
              <span
                className={
                  payload.headers.dmarc === "pass"
                    ? "text-emerald-400"
                    : "text-rose-400"
                }
              >
                {payload.headers.dmarc}
              </span>
            </div>
            <div>Return-Path: {payload.headers.returnPath}</div>
            {payload.headers.xOriginatingIp && (
              <div>X-Originating-IP: {payload.headers.xOriginatingIp}</div>
            )}
          </div>
        )}
      </div>

      <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
        {payload.bodyHtml}
      </div>

      {payload.links && payload.links.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex flex-wrap gap-2">
            {payload.links.map((lnk, idx) => (
              <button
                key={idx}
                onMouseEnter={() => onHoverLink(lnk.href)}
                onMouseLeave={() => onHoverLink(null)}
                onClick={() => onClickLink(Boolean(lnk.isCredentialForm))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-strong text-xs font-semibold text-white cursor-pointer"
              >
                {lnk.label}
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          {hoveredLink && (
            <div className="text-xs font-mono text-amber-300 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5">
              Link destination: {hoveredLink}
            </div>
          )}
        </div>
      )}

      {payload.attachments && payload.attachments.length > 0 && (
        <div className="pt-2 space-y-2">
          <p className="text-xs text-slate-400 font-medium">Attachments</p>
          {payload.attachments.map((att, idx) => (
            <div
              key={idx}
              onClick={() => onClickLink(false)}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs hover:border-amber-500/50 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-amber-400" />
                <span className="font-mono text-slate-200">{att.name}</span>
                <span className="text-slate-500">({att.size})</span>
              </div>
              <span className="text-cyan-400">Open Attachment</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChatViewer({
  payload,
  onTriggerAction,
}: {
  payload: ChatPayload;
  onTriggerAction: () => void;
}) {
  return (
    <div className="p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold text-xs flex items-center justify-center">
            {payload.avatarInitials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-slate-100">
                {payload.senderName}
              </span>
              {payload.isExternalBadge && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold uppercase">
                  External
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-mono">
              {payload.platform} • {payload.senderHandle}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {payload.messages.map((m, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 max-w-xl"
          >
            <p className="text-sm text-slate-200">{m.text}</p>
            <span className="block text-[10px] text-slate-500 mt-1.5">
              {m.timestamp}
            </span>
          </div>
        ))}
      </div>

      {payload.promptActionLabel && (
        <div className="pt-2">
          <button
            onClick={onTriggerAction}
            className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-strong text-xs font-semibold text-white cursor-pointer"
          >
            {payload.promptActionLabel}
          </button>
        </div>
      )}
    </div>
  );
}

function UrlViewer({
  payload,
  onOpenCredentialPrompt,
}: {
  payload: UrlPayload;
  onOpenCredentialPrompt: () => void;
}) {
  return (
    <div className="p-5 space-y-4">
      <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs">
          <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span className="font-mono text-slate-200 break-all">
            {payload.actualUrl}
          </span>
        </div>
        <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
          <span>Claimed Link: {payload.displayUrl}</span>
          <span>•</span>
          <span>TLS: {payload.sslIssuer}</span>
        </div>
        {payload.punycodeWarning && (
          <div className="flex items-start gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded p-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{payload.punycodeWarning}</span>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 space-y-4 text-center max-w-lg mx-auto">
        <h3 className="text-base font-semibold text-slate-100">
          {payload.pageTitle}
        </h3>
        <p className="text-sm text-slate-300">{payload.bodySummary}</p>
        {payload.hasCredentialForm && (
          <button
            onClick={onOpenCredentialPrompt}
            className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-strong text-xs font-semibold text-white cursor-pointer"
          >
            Proceed to Simulated Sign-In Form
          </button>
        )}
      </div>
    </div>
  );
}

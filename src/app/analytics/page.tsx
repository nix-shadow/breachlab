"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  MousePointerClick,
  Flag,
  Clock,
  ShieldAlert,
  Download,
  Award,
  Wifi,
  Copy,
  Check,
  Trophy,
} from "lucide-react";

interface LeaderboardEntry {
  name: string;
  department: string;
  decisions: number;
  correct: number;
  modulesCompleted: number;
  xp: number;
}

interface AnalyticsData {
  scope: "organization" | "personal";
  summary: {
    totalDecisions: number;
    accuracyRate: number;
    reportedCount: number;
    clickedCount: number;
    credSubmittedCount: number;
    avgResponseSeconds: number;
    completedModules: number;
    totalXp?: number;
  };
  channelStats: Record<
    string,
    { total: number; correct: number; clicked: number }
  >;
  tierStats?: Record<string, { total: number; correct: number }>;
  leaderboard?: LeaderboardEntry[];
  recentEvents: Array<{
    id: string;
    scenarioTitle: string;
    channel: string;
    actor: string;
    action: string;
    isCorrect: boolean | null;
    responseTimeMs: number | null;
    createdAt: string;
  }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [lanUrl, setLanUrl] = useState<string>("");
  const [copiedLan, setCopiedLan] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAll = () => {
      Promise.all([
        fetch("/api/analytics", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/network-info", { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => null),
      ]).then(([d, net]) => {
        setData(d);
        if (net?.primaryUrl) setLanUrl(net.primaryUrl);
        setLoading(false);
      });
    };
    loadAll();
    window.addEventListener("sentinel-auth-changed", loadAll);
    return () => window.removeEventListener("sentinel-auth-changed", loadAll);
  }, []);

  if (loading || !data) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading awareness telemetry...
      </div>
    );
  }

  const { summary, channelStats, tierStats, recentEvents, scope } = data;

  function downloadFile(content: string, filename: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const header = "Scenario,Channel,Actor,Action,Correct,ResponseMs,CreatedAt\n";
    const rows = recentEvents
      .map(
        (ev) =>
          `"${ev.scenarioTitle.replace(/"/g, '""')}",${ev.channel},"${ev.actor}",${ev.action},${ev.isCorrect ?? ""},${ev.responseTimeMs ?? ""},${ev.createdAt}`
      )
      .join("\n");
    downloadFile(header + rows, "sentinelsim-analytics.csv", "text/csv");
  }

  function exportJson() {
    downloadFile(
      JSON.stringify(data, null, 2),
      "sentinelsim-analytics.json",
      "application/json"
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">
            Awareness &amp; Risk Analytics
          </h1>
          <p className="text-sm text-slate-400">
            Telemetry scope:{" "}
            <span className="text-emerald-400 font-medium capitalize">
              {scope}
            </span>{" "}
            • Earned XP:{" "}
            <span className="text-amber-300 font-semibold">
              {summary.totalXp ?? 0} XP
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Award className="h-3.5 w-3.5" />
            {summary.totalXp ?? 0} XP
          </span>
          <Link
            href="/join"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
          >
            <Wifi className="h-3.5 w-3.5" />
            LAN Join
          </Link>
          <Link
            href="/certificate"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
          >
            <Award className="h-3.5 w-3.5" />
            Certificate
          </Link>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
        </div>
      </div>

      {/* Local LAN Classroom Join URL Banner */}
      {lanUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-cyan-100">
            <Wifi className="h-4 w-4 text-cyan-400 shrink-0" />
            <div>
              <strong className="text-cyan-300">
                Local LAN Classroom Mode:
              </strong>{" "}
              Share this URL on the same Wi-Fi/LAN so participants can join with{" "}
              <strong>username only</strong> (run{" "}
              <code className="px-1 py-0.5 rounded bg-slate-900 font-mono text-[11px]">
                npm run dev:lan
              </code>
              ):
            </div>
          </div>
          <div className="flex items-center gap-2">
            <code className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 font-mono text-emerald-300">
              {lanUrl}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(lanUrl);
                setCopiedLan(true);
                window.setTimeout(() => setCopiedLan(false), 1500);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              {copiedLan ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Detection Accuracy"
          value={`${summary.accuracyRate}%`}
          sub={`${summary.totalDecisions} total decisions`}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
        />
        <KpiCard
          title="Phish Reported"
          value={String(summary.reportedCount)}
          sub="Threats flagged by users"
          icon={<Flag className="h-4 w-4 text-cyan-400" />}
        />
        <KpiCard
          title="Risky Clicks / Creds"
          value={`${summary.clickedCount + summary.credSubmittedCount}`}
          sub={`${summary.credSubmittedCount} credential submissions`}
          icon={<MousePointerClick className="h-4 w-4 text-rose-400" />}
        />
        <KpiCard
          title="Avg Response Time"
          value={`${summary.avgResponseSeconds}s`}
          sub={`${summary.completedModules} training modules done`}
          icon={<Clock className="h-4 w-4 text-amber-400" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Activity className="h-4 w-4 text-cyan-400" />
            Channel Breakdown
          </div>
          <div className="space-y-4">
            {Object.entries(channelStats).map(([ch, st]) => {
              const pct =
                st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
              return (
                <div key={ch} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="uppercase font-medium text-slate-200">
                      {ch}
                    </span>
                    <span className="text-slate-400">
                      {pct}% accurate ({st.correct}/{st.total})
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {tierStats && (
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Accuracy by Level Tier
              </div>
              {Object.entries(tierStats).map(([tier, st]) => {
                const pct =
                  st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                return (
                  <div key={tier} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="capitalize text-slate-300">{tier}</span>
                      <span className="text-slate-400">
                        {pct}% ({st.correct}/{st.total})
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-cyan-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <ShieldAlert className="h-4 w-4 text-emerald-400" />
            Recent Simulation Decisions
          </div>
          {recentEvents.length === 0 ? (
            <p className="text-sm text-slate-400">
              No simulation events recorded yet. Run scenarios in the Simulator
              to populate telemetry.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-200">
                      {ev.scenarioTitle}
                    </p>
                    <p className="text-slate-400">
                      {ev.actor} •{" "}
                      <span className="uppercase">{ev.channel}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="px-2 py-0.5 rounded bg-slate-900 text-slate-300">
                      {ev.action}
                    </code>
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        ev.isCorrect
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {ev.isCorrect ? "Pass" : "Fail"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Participant Leaderboard */}
      {data.leaderboard && data.leaderboard.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Trophy className="h-4 w-4 text-amber-400" />
            Live Classroom / Team Leaderboard
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Rank</th>
                  <th className="py-2 pr-4">Participant</th>
                  <th className="py-2 pr-4">Class / Team</th>
                  <th className="py-2 pr-4">Simulations</th>
                  <th className="py-2 pr-4">Modules</th>
                  <th className="py-2 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.leaderboard.map((row, idx) => (
                  <tr key={`${row.name}-${idx}`} className="text-slate-200">
                    <td className="py-2.5 pr-4 font-mono text-amber-300">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{row.name}</td>
                    <td className="py-2.5 pr-4 text-slate-400">
                      {row.department}
                    </td>
                    <td className="py-2.5 pr-4">
                      {row.correct}/{row.decisions} passed
                    </td>
                    <td className="py-2.5 pr-4">{row.modulesCompleted}</td>
                    <td className="py-2.5 text-right font-mono font-bold text-emerald-300">
                      {row.xp} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  sub,
  icon,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{title}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold text-slate-50">{value}</div>
      <div className="text-xs text-slate-400">{sub}</div>
    </div>
  );
}

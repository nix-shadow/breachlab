"use client";

import { useEffect, useState } from "react";
import { Award, Printer, ShieldCheck } from "lucide-react";

interface CertStats {
  name: string;
  department: string;
  totalDecisions: number;
  accuracyRate: number;
  completedModules: number;
  totalXp: number;
}

function getRank(xp: number): string {
  if (xp >= 1000) return "Master Defender";
  if (xp >= 500) return "Security Architect";
  if (xp >= 200) return "SOC Analyst";
  return "Cyber Cadet";
}

export default function CertificatePage() {
  const [stats, setStats] = useState<CertStats | null>(null);
  const [issuedDate, setIssuedDate] = useState<string>("");

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/analytics", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([me, an]) => {
      setStats({
        name: me.user?.name || "Guest Participant",
        department: me.user?.department || "Sandbox Training",
        totalDecisions: an.summary?.totalDecisions ?? 0,
        accuracyRate: an.summary?.accuracyRate ?? 0,
        completedModules: an.summary?.completedModules ?? 0,
        totalXp: an.summary?.totalXp ?? 0,
      });
      setIssuedDate(new Date().toLocaleDateString());
    });
  }, []);

  if (!stats) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Preparing certificate...
      </div>
    );
  }

  const rank = getRank(stats.totalXp);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-50">
            Awareness Readiness Certificate
          </h1>
          <p className="text-xs text-slate-400">
            Print or save as PDF to verify completed training and simulations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      <div className="rounded-2xl border-2 border-emerald-500/40 bg-slate-900 p-8 sm:p-12 text-center space-y-6 shadow-2xl print:border-emerald-700 print:bg-white print:text-slate-900">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono uppercase tracking-wider print:text-emerald-800">
          <ShieldCheck className="h-4 w-4" />
          SentinelSim Verified Readiness
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400 print:text-slate-600">
            Certificate of Completion
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-50 print:text-slate-950">
            {stats.name}
          </h2>
          <p className="text-sm text-slate-400 print:text-slate-600">
            {stats.department}
          </p>
        </div>

        <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed print:text-slate-700">
          has completed interactive cybersecurity awareness simulations,
          real-world attack kill-chain analysis, and defensive readiness
          exercises on SentinelSim.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 print:border-slate-300 print:bg-slate-50">
            <p className="text-[10px] uppercase text-slate-400">Rank</p>
            <p className="text-sm font-bold text-cyan-300 print:text-cyan-800">
              {rank}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 print:border-slate-300 print:bg-slate-50">
            <p className="text-[10px] uppercase text-slate-400">Total XP</p>
            <p className="text-sm font-bold font-mono text-amber-300 print:text-amber-800">
              {stats.totalXp} XP
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 print:border-slate-300 print:bg-slate-50">
            <p className="text-[10px] uppercase text-slate-400">Accuracy</p>
            <p className="text-sm font-bold font-mono text-emerald-300 print:text-emerald-800">
              {stats.accuracyRate}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 print:border-slate-300 print:bg-slate-50">
            <p className="text-[10px] uppercase text-slate-400">Modules</p>
            <p className="text-sm font-bold font-mono text-slate-100 print:text-slate-900">
              {stats.completedModules}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-slate-800 text-xs text-slate-400 print:border-slate-300 print:text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Award className="h-4 w-4 text-emerald-400" />
            Issued: {issuedDate}
          </span>
          <span className="font-mono">Decisions: {stats.totalDecisions}</span>
        </div>
      </div>
    </div>
  );
}

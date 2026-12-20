"use client";

import { useState } from "react";
import { SearchCheck, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";

interface Finding {
  indicator: string;
  severity: "high" | "medium" | "low";
  points: number;
  explanation: string;
}

interface AnalysisResult {
  riskScore: number;
  verdict: string;
  findings: Finding[];
}

const PRESETS = [
  {
    label: "M365 Header Phish",
    text: `From: Microsoft Security <no-reply@micr0soft-security-alerts.com>\nReturn-Path: bounce@mail-relay-192.ru\nSPF: softfail | DKIM: none | DMARC: fail\nSubject: URGENT: Your account will be suspended in 2 hours! Verify now.`,
  },
  {
    label: "Homoglyph URL",
    text: `https://xn--ppleid-9ta.support-verify.net/signin\nClick bit.ly/free-nitro-claim-fast to claim immediately!`,
  },
  {
    label: "OAuth Consent Attack",
    text: `Authorize TenantGuard App:\nhttps://login.microsoftonline.com/common/oauth2/v2.0/authorize?scope=Mail.ReadWrite+Files.ReadWrite.All+offline_access`,
  },
  {
    label: "Legit Internal Email",
    text: `From: IT Ops <it-ops@acme-corp.internal>\nSPF: pass | DKIM: pass | DMARC: pass\nScheduled maintenance this Saturday. No action needed.`,
  },
];

export default function IndicatorAnalyzerPage() {
  const [input, setInput] = useState(PRESETS[0].text);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function runAnalysis(textToAnalyze: string) {
    setLoading(true);
    const res = await fetch("/api/tools/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: textToAnalyze }),
    });
    if (res.ok) {
      setResult(await res.json());
    }
    setLoading(false);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 flex items-center gap-2">
          <SearchCheck className="h-6 w-6 text-accent" />
          Indicator &amp; Header Analyzer
        </h1>
        <p className="text-sm text-slate-400">
          Paste raw email headers (SPF/DKIM/DMARC), suspicious URLs, OAuth
          prompts, or message text to inspect homoglyphs and risk indicators.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setInput(p.text);
              void runAnalysis(p.text);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-cyan-400" />
            {p.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
        <textarea
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste raw headers, URL, or suspicious message..."
          className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="button"
          disabled={loading}
          onClick={() => void runAnalysis(input)}
          className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-strong text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Analyze Indicators"}
        </button>
      </div>

      {result && (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {result.riskScore >= 25 ? (
                <AlertTriangle className="h-7 w-7 text-rose-400" />
              ) : (
                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
              )}
              <div>
                <h2 className="text-lg font-bold text-slate-100">
                  {result.verdict}
                </h2>
                <p className="text-xs text-slate-400">
                  Heuristic risk score across authentication, domain, OAuth, and
                  pretext checks
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold font-mono text-slate-50">
                {result.riskScore}
                <span className="text-sm text-slate-400">/100</span>
              </div>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all ${
                result.riskScore >= 60
                  ? "bg-rose-500"
                  : result.riskScore >= 25
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              }`}
              style={{ width: `${result.riskScore}%` }}
            />
          </div>

          <div className="space-y-2.5">
            {result.findings.map((f, i) => (
              <div
                key={i}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        f.severity === "high"
                          ? "bg-rose-500/20 text-rose-300"
                          : f.severity === "medium"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {f.severity}
                    </span>
                    <span className="font-semibold text-slate-100">
                      {f.indicator}
                    </span>
                  </div>
                  {f.points > 0 && (
                    <span className="text-xs font-mono text-rose-300">
                      +{f.points}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">{f.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

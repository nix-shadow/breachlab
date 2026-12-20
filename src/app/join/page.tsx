"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Wifi, Swords, MailWarning, Copy, Check } from "lucide-react";
import { LEVELS, type DifficultyTier } from "@/lib/levels";
import { useLevel } from "@/components/LevelContext";

export default function LanJoinPage() {
  const router = useRouter();
  const { selectedLevel, setSelectedLevel } = useLevel();
  const [username, setUsername] = useState("");
  const [group, setGroup] = useState("");
  const [level, setLevel] = useState<DifficultyTier>(
    selectedLevel === "all" ? "intermediate" : selectedLevel
  );
  const [joinUrl, setJoinUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/network-info", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.primaryUrl) setJoinUrl(`${d.primaryUrl}/join`);
      })
      .catch(() => {});
  }, []);

  async function handleJoin(target: "/lab" | "/simulator") {
    if (!username.trim()) {
      setError("Please enter your username first.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/username", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username.trim(),
        group: group.trim() || undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Could not join session");
      return;
    }
    setSelectedLevel(level);
    window.dispatchEvent(new Event("breachlab-auth-changed"));
    router.push(target);
  }

  return (
    <div className="max-w-lg mx-auto space-y-6 py-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7 space-y-5">
        <div className="space-y-2 text-center">
          <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <Wifi className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-slate-50">
            Join Classroom / LAN Session
          </h1>
          <p className="text-xs text-slate-400">
            No password or email needed. Enter your username, pick your level,
            and start immediately.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-300 mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g., Maya_Class10"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">
              Class / Team (Optional)
            </label>
            <input
              type="text"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="e.g., Grade 10A or Blue Team"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">
              Starting Level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as DifficultyTier)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              {LEVELS.map((l) => (
                <option key={l.tier} value={l.tier}>
                  {l.label} — {l.gradeLabel}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleJoin("/lab")}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Swords className="h-4 w-4" />
              Enter Attack Lab
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleJoin("/simulator")}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <MailWarning className="h-4 w-4" />
              Enter Quiz Simulator
            </button>
          </div>
        </div>

        {joinUrl && (
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <div className="truncate">
              <span className="text-slate-500 block">Share on same LAN:</span>
              <code className="font-mono text-cyan-300">{joinUrl}</code>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(joinUrl);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              }}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              {copied ? (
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
        )}
      </div>
    </div>
  );
}

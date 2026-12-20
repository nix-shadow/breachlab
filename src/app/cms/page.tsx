"use client";

import { useEffect, useState } from "react";
import { Wrench, PlusCircle, Lock } from "lucide-react";
import { LEVELS, type DifficultyTier } from "@/lib/levels";

interface UserInfo {
  role: "admin" | "instructor" | "learner";
  name: string;
}

export default function CmsPage() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"program" | "scenario">("program");
  const [statusMsg, setStatusMsg] = useState("");

  // Program form
  const [progTitle, setProgTitle] = useState("");
  const [progDesc, setProgDesc] = useState("");
  const [progCategory, setProgCategory] = useState("phishing");
  const [progTier, setProgTier] = useState<DifficultyTier>("basic");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonMd, setLessonMd] = useState("");

  // Scenario form
  const [scnTitle, setScnTitle] = useState("");
  const [scnTier, setScnTier] = useState<DifficultyTier>("intermediate");
  const [scnIsPhish, setScnIsPhish] = useState(true);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [redFlagIndicator, setRedFlagIndicator] = useState("");
  const [redFlagExplain, setRedFlagExplain] = useState("");

  useEffect(() => {
    const syncAuth = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setUser(d.user ?? null);
          setLoading(false);
        });
    };
    syncAuth();
    window.addEventListener("breachlab-auth-changed", syncAuth);
    return () => window.removeEventListener("breachlab-auth-changed", syncAuth);
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Checking permissions...
      </div>
    );
  }

  if (!user || (user.role !== "admin" && user.role !== "instructor")) {
    return (
      <div className="max-w-lg mx-auto rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-slate-100">
          Instructor or Org Admin Required
        </h1>
        <p className="text-sm text-slate-400">
          Use the <strong>Sign In</strong> button in the top bar and pick{" "}
          <strong>Org Admin</strong> or <strong>Instructor</strong> to author
          training programs and simulation scenarios.
        </p>
      </div>
    );
  }

  async function createProgram(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    const tierMeta = LEVELS.find((l) => l.tier === progTier) ?? LEVELS[1];
    const mappedDiff =
      progTier === "newbie" || progTier === "basic"
        ? "beginner"
        : progTier === "intermediate"
          ? "intermediate"
          : "advanced";
    const res = await fetch("/api/programs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: progTitle,
        description: progDesc,
        category: progCategory,
        difficulty: mappedDiff,
        difficultyTier: progTier,
        educationLevel: tierMeta.educationLevel,
        estimatedMinutes: 15,
        lessonTitle: lessonTitle || "Core Awareness Lesson",
        lessonMarkdown: lessonMd,
      }),
    });
    if (res.ok) {
      setStatusMsg("Training program published successfully!");
      setProgTitle("");
      setProgDesc("");
      setLessonTitle("");
      setLessonMd("");
    } else {
      const err = await res.json().catch(() => ({}));
      setStatusMsg(err.error || "Failed to create program");
    }
  }

  async function createEmailScenario(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    const payload = {
      senderName,
      senderEmail,
      recipientEmail: "you@company.local",
      subject,
      receivedAt: "Just now",
      headers: {
        spf: scnIsPhish ? "fail" : "pass",
        dkim: scnIsPhish ? "none" : "pass",
        dmarc: scnIsPhish ? "fail" : "pass",
        returnPath: senderEmail,
      },
      bodyHtml: bodyText,
    };
    const redFlags = redFlagIndicator
      ? [
          {
            indicator: redFlagIndicator,
            explanation: redFlagExplain || "Annotated by instructor.",
            severity: scnIsPhish ? "high" : "low",
          },
        ]
      : [];

    const scnMeta = LEVELS.find((l) => l.tier === scnTier) ?? LEVELS[2];
    const mappedScnDiff =
      scnTier === "newbie" || scnTier === "basic"
        ? "easy"
        : scnTier === "intermediate"
          ? "medium"
          : "hard";
    const res = await fetch("/api/scenarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: scnTitle,
        channel: "email",
        difficulty: mappedScnDiff,
        difficultyTier: scnTier,
        educationLevel: scnMeta.educationLevel,
        category: scnIsPhish ? "custom-phish" : "legitimate-ops",
        isPhish: scnIsPhish,
        payload,
        redFlags,
      }),
    });
    if (res.ok) {
      setStatusMsg("Email simulation scenario added to Simulator!");
      setScnTitle("");
      setSenderName("");
      setSenderEmail("");
      setSubject("");
      setBodyText("");
      setRedFlagIndicator("");
      setRedFlagExplain("");
    } else {
      const err = await res.json().catch(() => ({}));
      setStatusMsg(err.error || "Failed to create scenario");
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 flex items-center gap-2">
            <Wrench className="h-5 w-5 text-violet-400" />
            Training &amp; Scenario Authoring CMS
          </h1>
          <p className="text-sm text-slate-400">
            Publish cybersecurity awareness courses or new interactive
            simulations.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setTab("program")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              tab === "program"
                ? "bg-emerald-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            New Training Program
          </button>
          <button
            onClick={() => setTab("scenario")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              tab === "scenario"
                ? "bg-emerald-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            New Email Scenario
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {statusMsg}
        </div>
      )}

      {tab === "program" ? (
        <form
          onSubmit={createProgram}
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Program Title
              </label>
              <input
                required
                value={progTitle}
                onChange={(e) => setProgTitle(e.target.value)}
                placeholder="e.g., Ransomware Incident Readiness"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Category
                </label>
                <input
                  required
                  value={progCategory}
                  onChange={(e) => setProgCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Level / Education Tier
                </label>
                <select
                  value={progTier}
                  onChange={(e) => setProgTier(e.target.value as DifficultyTier)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                >
                  {LEVELS.map((l) => (
                    <option key={l.tier} value={l.tier}>
                      {l.shortLabel} ({l.gradeLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Description
            </label>
            <textarea
              required
              rows={2}
              value={progDesc}
              onChange={(e) => setProgDesc(e.target.value)}
              placeholder="Describe what learners will master in this program..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Initial Lesson Title
            </label>
            <input
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="Module 1: Core Concepts"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Lesson Content (Markdown)
            </label>
            <textarea
              required
              rows={5}
              value={lessonMd}
              onChange={(e) => setLessonMd(e.target.value)}
              placeholder="### Key Takeaways..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Publish Training Program
          </button>
        </form>
      ) : (
        <form
          onSubmit={createEmailScenario}
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">
                Scenario Title
              </label>
              <input
                required
                value={scnTitle}
                onChange={(e) => setScnTitle(e.target.value)}
                placeholder="e.g., Fake DocuSign Invoice"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Level / Education Tier
              </label>
              <select
                value={scnTier}
                onChange={(e) => setScnTier(e.target.value as DifficultyTier)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              >
                {LEVELS.map((l) => (
                  <option key={l.tier} value={l.tier}>
                    {l.shortLabel} ({l.gradeLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="isPhish"
              type="checkbox"
              checked={scnIsPhish}
              onChange={(e) => setScnIsPhish(e.target.checked)}
              className="rounded border-slate-700"
            />
            <label htmlFor="isPhish" className="text-xs text-slate-300">
              This scenario is a Phishing / Malicious simulation
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Sender Display Name
              </label>
              <input
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="DocuSign Notifications"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Sender Email
              </label>
              <input
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="alerts@docusign-verify.co"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Subject</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Action Required: Review Vendor Contract #9921"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Email Body
            </label>
            <textarea
              required
              rows={4}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Primary Red Flag Indicator
              </label>
              <input
                value={redFlagIndicator}
                onChange={(e) => setRedFlagIndicator(e.target.value)}
                placeholder="Lookalike domain (.co instead of docusign.com)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Explanation
              </label>
              <input
                value={redFlagExplain}
                onChange={(e) => setRedFlagExplain(e.target.value)}
                placeholder="Why this indicator matters..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Create Simulation Scenario
          </button>
        </form>
      )}
    </div>
  );
}

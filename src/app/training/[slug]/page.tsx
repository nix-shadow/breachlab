"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, HelpCircle, BookOpen } from "lucide-react";
import { VoiceControlBar } from "@/components/VoiceControlBar";
import type { QuizQuestion } from "@/lib/types";

interface ModuleItem {
  id: string;
  orderIndex: number;
  title: string;
  type: "lesson" | "quiz" | "branching";
  contentMarkdown: string;
  quiz: QuizQuestion[] | null;
  completed: boolean;
  score: number | null;
}

interface ProgramDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimatedMinutes: number;
}

export default function TrainingPlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-slate-400">
          Loading course...
        </div>
      }
    >
      <TrainingPlayerInner params={params} />
    </Suspense>
  );
}

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function LessonMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="text-base font-semibold text-emerald-300 pt-2"
            >
              {renderInlineFormatting(line.slice(4))}
            </h3>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h2 key={idx} className="text-lg font-bold text-slate-100 pt-2">
              {renderInlineFormatting(line.slice(3))}
            </h2>
          );
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-cyan-400 mt-0.5">•</span>
              <span>{renderInlineFormatting(line.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          return (
            <p key={idx} className="pl-2">
              {renderInlineFormatting(line)}
            </p>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

function TrainingPlayerInner({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [program, setProgram] = useState<ProgramDetail | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/programs/${slug}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setProgram(data.program);
          setModules(data.modules);
          if (data.modules.length > 0) {
            setActiveId(data.modules[0].id);
          }
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const active = modules.find((m) => m.id === activeId) ?? modules[0] ?? null;

  async function markCompleted(moduleId: string, score = 100) {
    const res = await fetch(`/api/programs/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moduleId, score }),
    });
    if (res.ok) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId ? { ...m, completed: true, score } : m
        )
      );
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading course...
      </div>
    );
  }

  if (!program) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-slate-300">Program not found.</p>
        <Link href="/training" className="text-emerald-400 text-sm underline">
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/training"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Training Catalog
        </Link>
        <h1 className="text-2xl font-bold text-slate-50">{program.title}</h1>
        <p className="text-sm text-slate-400">{program.description}</p>
      </div>

      {active && (
        <VoiceControlBar
          narrationText={`${active.title}. ${active.contentMarkdown.replace(/[#*`]/g, "")}`}
          autoNarrateKey={active.id}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-2">
          {modules.map((m, idx) => (
            <button
              key={m.id}
              onClick={() => {
                setActiveId(m.id);
                setQuizSubmitted(false);
                setSubmittedScore(null);
                setAnswers({});
              }}
              className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                active?.id === m.id
                  ? "border-cyan-500/60 bg-slate-900"
                  : "border-slate-800 bg-slate-900/40 hover:bg-slate-900/80"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  {m.type === "quiz" ? (
                    <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
                  )}
                  <span>Module {idx + 1}</span>
                </div>
                {m.completed && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </div>
              <p className="text-sm font-semibold text-slate-100 mt-1">
                {m.title}
              </p>
            </button>
          ))}
        </aside>

        <section className="lg:col-span-8">
          {active && (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <span className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
                  {active.type}
                </span>
                <h2 className="text-xl font-semibold text-slate-100 mt-1">
                  {active.title}
                </h2>
              </div>

              {active.contentMarkdown && (
                <LessonMarkdown content={active.contentMarkdown} />
              )}

              {active.type === "lesson" && (
                <div className="pt-4 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={() => markCompleted(active.id, 100)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {active.completed ? "Completed" : "Mark Lesson Complete"}
                  </button>
                </div>
              )}

              {active.type === "quiz" && active.quiz && (
                <div className="space-y-5 pt-2">
                  {active.quiz.map((q, qIdx) => {
                    const chosen = answers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
                      >
                        <p className="text-sm font-medium text-slate-100">
                          {qIdx + 1}. {q.prompt}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = optIdx === q.correctIndex;
                            let cls =
                              "border-slate-800 bg-slate-900 hover:border-slate-600 text-slate-300";
                            if (quizSubmitted) {
                              if (isCorrect) {
                                cls =
                                  "border-emerald-500 bg-emerald-500/15 text-emerald-200";
                              } else if (isSelected && !isCorrect) {
                                cls =
                                  "border-rose-500 bg-rose-500/15 text-rose-200";
                              }
                            } else if (isSelected) {
                              cls =
                                "border-cyan-500 bg-cyan-500/15 text-cyan-200";
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: optIdx,
                                  }))
                                }
                                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className="text-xs text-slate-400 bg-slate-900 rounded p-2.5 border border-slate-800">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={quizSubmitted}
                      onClick={() => {
                        setQuizSubmitted(true);
                        const total = active.quiz!.length;
                        const right = active.quiz!.filter(
                          (q) => answers[q.id] === q.correctIndex
                        ).length;
                        const score = Math.round((right / total) * 100);
                        setSubmittedScore(score);
                        markCompleted(active.id, score);
                      }}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white ${
                        quizSubmitted
                          ? "bg-emerald-700/70 cursor-not-allowed opacity-90"
                          : "bg-emerald-600 hover:bg-emerald-500 cursor-pointer"
                      }`}
                    >
                      {quizSubmitted ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Submitted • {submittedScore ?? active.score ?? 100}%
                        </>
                      ) : (
                        "Submit Quiz"
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

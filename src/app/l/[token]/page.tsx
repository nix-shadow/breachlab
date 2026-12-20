"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2, ArrowRight, Swords } from "lucide-react";
import { labUrlFor } from "@/lib/campaign-map";

interface LandingInfo {
  token: string;
  campaignName: string;
  channel: string;
  targetLabel: string;
  alreadySubmitted: boolean;
}

export default function SafeLandingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-slate-400">
          Loading simulation...
        </div>
      }
    >
      <SafeLandingInner params={params} />
    </Suspense>
  );
}

function SafeLandingInner({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [info, setInfo] = useState<LandingInfo | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/landing/${token}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) {
          setNotFound(true);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setInfo(data);
      });
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const fieldsTouched = [];
    if (username) fieldsTouched.push("username");
    if (password) fieldsTouched.push("password");
    await fetch(`/api/landing/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fieldsTouched }),
    });
    setPassword("");
    setSubmitted(true);
  }

  if (notFound) {
    return (
      <div className="max-w-md mx-auto rounded-xl border border-slate-800 bg-slate-900 p-8 text-center space-y-3">
        <p className="text-slate-200 font-semibold">Invalid Simulation Link</p>
        <Link href="/" className="text-emerald-400 text-xs underline">
          Return to SentinelSim
        </Link>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Verifying link...
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-amber-500/40 bg-slate-900 p-8 space-y-5 text-center">
        <div className="h-12 w-12 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center mx-auto">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-50">
          This Was a Simulated Security Test!
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          You interacted with a safe awareness simulation from campaign{" "}
          <strong className="text-slate-100">{info.campaignName}</strong> (
          <span className="uppercase">{info.channel}</span>).
        </p>
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-center gap-2 text-left">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            <strong>Safety Guarantee:</strong> Zero credentials were stored or
            transmitted. Only metadata (fields touched) was recorded.
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            href={labUrlFor({ name: info.campaignName, channel: info.channel })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
          >
            <Swords className="h-4 w-4" />
            Watch the Full Attack in the Lab
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/training"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
          >
            Complete a Quick Refresher Course
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5">
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200 flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>
          Simulated {info.channel.toUpperCase()} Landing Page — Do not enter real
          passwords. Metadata-only logging is active.
        </span>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-bold text-slate-100">
          Verify Your Account Access
        </h1>
        <p className="text-xs text-slate-400">
          Session required to continue to the requested resource.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Work Email / Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="demo.user@company.local"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Password (Demo Only)
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="test-input"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer"
        >
          Sign In
        </button>
      </form>
    </div>
  );
}

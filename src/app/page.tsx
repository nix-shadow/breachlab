"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Swords,
  MailWarning,
  BookOpen,
  BarChart3,
  Wrench,
  Wifi,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { LEVELS, type DifficultyTier } from "@/lib/levels";
import { useLevel } from "@/components/LevelContext";

export default function HomePage() {
  const router = useRouter();
  const { selectedLevel, setSelectedLevel } = useLevel();

  function launchLevel(tier: DifficultyTier, target: "/simulator" | "/training") {
    setSelectedLevel(tier);
    router.push(target);
  }

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* Hero — asymmetric 7/5 with a live preview panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-2 sm:pt-6">
        <div className="lg:col-span-7 space-y-5">
          <p className="eyebrow">BreachLab · attack awareness range</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-50 leading-[1.05]">
            See the attack{" "}
            <span className="text-accent">before</span> it reaches your inbox.
          </h1>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed max-w-[58ch]">
            Animated kill-chains, hands-on phishing sandboxes, and classroom
            campaigns. Built for everyone from Class 1–5 to Master&apos;s level
            red-team students.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/lab" className="btn btn-primary px-5 py-2.5 text-sm">
              <Swords className="h-4 w-4" />
              Launch Attack Lab
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/simulator" className="btn btn-ghost px-5 py-2.5 text-sm">
              Inbox &amp; Chat Simulator
            </Link>
            <Link
              href="/join"
              className="text-sm text-slate-400 hover:text-slate-200 underline-offset-4 hover:underline"
            >
              Join a LAN classroom →
            </Link>
          </div>
          <dl className="grid grid-cols-3 gap-4 pt-2 max-w-md font-mono">
            {[
              ["12", "kill-chains"],
              ["5", "skill tiers"],
              ["0", "real credentials stored"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="text-xl font-bold text-slate-100 tabular-nums">{value}</dt>
                <dd className="text-[10.5px] text-slate-500 leading-tight">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-5">
          <div className="panel p-4 space-y-3 shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">Live attack preview</span>
              <span className="chip">AiTM proxy</span>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[9.5px]">
              {["Recon", "Resource Dev", "Initial Access", "Execution", "Cred Access", "C2", "Persist"].map(
                (p, i) => (
                  <span
                    key={p}
                    className={`rounded px-1.5 py-0.5 border ${
                      i < 3
                        ? "border-accent/40 bg-accent-soft text-accent"
                        : "border-slate-800 text-slate-500"
                    }`}
                  >
                    {i + 1} {p}
                  </span>
                )
              )}
            </div>
            <div className="rounded-lg bg-black/60 border border-slate-800 p-3 font-mono text-[10.5px] leading-relaxed">
              <p className="text-slate-500 flex items-center gap-1">
                <Terminal className="h-3 w-3" /> attacker terminal
              </p>
              <p className="text-accent">$ evilginx --phishlets microsoft.yaml</p>
              <p className="text-slate-300">[ok] phishlet loaded: proxy + cookie capture</p>
              <p className="text-slate-300">[ok] Let&apos;s Encrypt cert issued (valid padlock)</p>
              <p className="text-rose-300">[packet] Set-Cookie: ESTSAUTHPERSISTENT… [CAPTURED]</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono">
              {[
                ["8", "phases"],
                ["6", "machines"],
                ["1", "safe exit"],
              ].map(([v, l]) => (
                <div key={l} className="rounded-md bg-slate-900 border border-slate-800 py-2">
                  <p className="text-sm font-bold text-accent tabular-nums">{v}</p>
                  <p className="text-[9.5px] text-slate-500">{l}</p>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] text-slate-500 leading-snug">
              Pause on any packet, inspect what was sent, and see exactly where a
              defense would have stopped it.
            </p>
          </div>
        </div>
      </section>

      {/* Level rail — compact rows, not five equal towers */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">Curriculum</p>
            <h2 className="text-xl font-bold text-slate-100">Pick your level</h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedLevel("all")}
            className={`text-xs px-3 py-1 rounded-full border cursor-pointer transition-colors ${
              selectedLevel === "all"
                ? "border-accent/50 bg-accent-soft text-accent"
                : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200"
            }`}
          >
            Show all levels
          </button>
        </div>

        <ul className="rounded-xl border border-slate-800 overflow-hidden divide-y divide-slate-800 bg-slate-900/40">
          {LEVELS.map((lvl) => {
            const isActive = selectedLevel === lvl.tier;
            return (
              <li
                key={lvl.tier}
                className={`grid grid-cols-12 items-center gap-3 px-4 py-3 transition-colors ${
                  isActive ? "bg-accent-soft/60" : "hover:bg-slate-900/70"
                }`}
              >
                <span className={`col-span-1 h-2 w-2 rounded-full ${lvl.dotClass}`} aria-hidden />
                <div className="col-span-11 sm:col-span-5 min-w-0">
                  <p className="text-sm font-semibold text-slate-100 truncate">
                    {lvl.label}
                    <span className={`ml-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${lvl.badgeClass}`}>
                      {lvl.gradeLabel}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{lvl.subtitle}</p>
                </div>
                <p className="hidden sm:block col-span-3 text-[10.5px] text-slate-500 truncate" title={lvl.frameworkRef}>
                  {lvl.frameworkRef}
                </p>
                <span className="hidden sm:block col-span-1 text-[10px] font-mono text-slate-500 text-right">
                  +{lvl.xpPerCorrect}
                </span>
                <div className="col-span-12 sm:col-span-2 flex justify-start sm:justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => launchLevel(lvl.tier, "/simulator")}
                    className="px-2 py-1 rounded-md bg-slate-800 hover:bg-accent hover:text-accent-ink text-[10.5px] font-semibold text-slate-100 transition-colors cursor-pointer"
                  >
                    Simulate
                  </button>
                  <button
                    type="button"
                    onClick={() => launchLevel(lvl.tier, "/training")}
                    className="px-2 py-1 rounded-md bg-transparent border border-slate-700 hover:border-slate-500 text-[10.5px] font-semibold text-slate-300 transition-colors cursor-pointer"
                  >
                    Learn
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Capability bands — alternating, with real UI mocks instead of equal cards */}
      <section className="space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <p className="eyebrow">Attack lab</p>
            <h2 className="text-2xl font-bold text-slate-100 leading-snug">
              Watch the whole kill-chain, then stop it.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed max-w-[52ch]">
              Every phase from reconnaissance to impact, with real attacker
              commands, victim decisions, and defense shields you can arm to
              see where the attack dies.
            </p>
            <Link href="/lab" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-strong">
              Open the Attack Lab <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-7 panel p-3.5 space-y-2 font-mono text-[10.5px]">
            <div className="flex flex-wrap gap-1.5">
              {["1 Recon", "2 Resource Dev", "3 Initial Access", "4 Execution", "5 Cred Access", "6 C2", "7 Persist"].map((p, i) => (
                <span key={p} className={`rounded border px-1.5 py-0.5 ${i <= 3 ? "border-accent/40 bg-accent-soft text-accent" : "border-slate-800 text-slate-500"}`}>
                  {p}
                </span>
              ))}
            </div>
            <div className="rounded-lg border border-slate-800 bg-black/50 p-2.5 leading-relaxed">
              <p className="text-cyan-300"># packet 2/5 · TLS ClientHello</p>
              <p className="text-slate-300">SNI: login-company-sso.com.edge-auth.net</p>
              <p className="text-slate-300">CERT: DigiCert Global G2 (VALID)</p>
              <p className="text-rose-300">TRUE REGISTRABLE DOMAIN: edge-auth.net</p>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-1.5 text-emerald-200">
              <span>SHIELD armed: FIDO2 / WebAuthn passkeys</span>
              <span className="font-bold">BLOCKED</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1 panel p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold text-slate-200">Join Classroom / LAN Session</span>
              <span className="chip">username only</span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-2">
              <div className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-400">Maya_Class10</div>
              <div className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-400">Grade 10A</div>
              <div className="rounded bg-accent text-accent-ink text-center text-[11px] font-bold py-1.5">Enter Attack Lab</div>
            </div>
            <p className="font-mono text-[10px] text-slate-500">Share on same LAN: http://192.168.1.20:3000/join</p>
          </div>
          <div className="lg:col-span-5 order-1 lg:order-2 space-y-3">
            <p className="eyebrow">Classroom mode</p>
            <h2 className="text-2xl font-bold text-slate-100 leading-snug">
              Runs on the school LAN. No accounts, no internet.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed max-w-[52ch]">
              Students join with a username, run quizzes side by side, and land on
              a live leaderboard. One command starts it:
              <code className="ml-1 rounded bg-slate-900 border border-slate-800 px-1.5 py-0.5 text-[11px] font-mono text-accent">npm run dev:lan</code>
            </p>
            <div className="flex items-center gap-4 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5"><Wifi className="h-3.5 w-3.5 text-accent" /> same Wi-Fi</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-accent" /> no passwords</span>
            </div>
          </div>
        </div>
      </section>

      {/* Tools strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-xl border border-slate-800 overflow-hidden bg-slate-800">
        {[
          { href: "/simulator", icon: MailWarning, title: "Inbox & Chat", desc: "Email, chat, URL scenarios with header forensics." },
          { href: "/training", icon: BookOpen, title: "Training", desc: "Tiered courses and quizzes from Class 1–5 to Master's." },
          { href: "/analytics", icon: BarChart3, title: "Analytics", desc: "Accuracy, risky clicks, response time, XP." },
          { href: "/cms", icon: Wrench, title: "Authoring", desc: "Build your own programs and scenarios." },
        ].map(({ href, icon: Icon, title, desc }) => (
          <Link key={href} href={href} className="group bg-slate-950 p-4 hover:bg-slate-900 transition-colors space-y-1.5">
            <Icon className="h-4 w-4 text-slate-500 group-hover:text-accent transition-colors" />
            <p className="text-sm font-semibold text-slate-100">{title}</p>
            <p className="text-[11px] text-slate-500 leading-snug">{desc}</p>
          </Link>
        ))}
      </section>

      {/* Closing CTA */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-50">Start where your class starts.</h2>
          <p className="text-sm text-slate-400">Five tiers, twelve kill-chains, zero real credentials.</p>
        </div>
        <Link href="/lab" className="btn btn-primary px-5 py-2.5 text-sm shrink-0">
          <Swords className="h-4 w-4" /> Launch Attack Lab
        </Link>
      </section>
    </div>
  );
}

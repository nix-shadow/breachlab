"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ShieldAlert,
  Wrench,
  LogIn,
  LogOut,
  X,
  Send,
  SearchCheck,
  Settings,
  Menu,
  Wifi,
  ChevronDown,
  Award,
} from "lucide-react";

interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "instructor" | "learner";
  department: string;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"username" | "password">("username");
  const [lanUsername, setLanUsername] = useState("");
  const [lanGroup, setLanGroup] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const syncMe = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) setUser(data.user ?? null);
        });
    };
    syncMe();
    window.addEventListener("breachlab-auth-changed", syncMe);
    return () => {
      active = false;
      window.removeEventListener("breachlab-auth-changed", syncMe);
    };
  }, []);

  async function handleLogin(loginEmail: string, loginPassword: string) {
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Login failed");
      return;
    }
    const data = await res.json();
    setUser(data.user);
    setModalOpen(false);
    window.dispatchEvent(new Event("breachlab-auth-changed"));
    router.refresh();
  }

  async function handleUsernameLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/username", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: lanUsername,
        group: lanGroup || undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not join");
      return;
    }
    const data = await res.json();
    setUser(data.user);
    setLanUsername("");
    setLanGroup("");
    setModalOpen(false);
    window.dispatchEvent(new Event("breachlab-auth-changed"));
    router.refresh();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.dispatchEvent(new Event("breachlab-auth-changed"));
    router.refresh();
  }

  const primaryNavItems = [
    { href: "/", label: "Overview" },
    { href: "/lab", label: "Attack Lab" },
    { href: "/simulator", label: "Simulator" },
    { href: "/training", label: "Training" },
    { href: "/analytics", label: "Analytics" },
  ];

  const toolsNavItems = [
    { href: "/join", label: "LAN Classroom Join", icon: Wifi },
    { href: "/certificate", label: "Readiness Certificate", icon: Award },
    { href: "/tools/analyzer", label: "Indicator Analyzer", icon: SearchCheck },
    { href: "/campaigns", label: "Campaigns & QR/USB", icon: Send },
    { href: "/cms", label: "Authoring CMS", icon: Wrench },
    { href: "/settings", label: "Safety Policies", icon: Settings },
  ];

  const navItems = [...primaryNavItems, ...toolsNavItems];
  const isToolsActive = toolsNavItems.some((item) => pathname.startsWith(item.href));

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="h-8 w-8 rounded-lg bg-accent/10 border border-accent/40 flex items-center justify-center text-accent transition-colors group-hover:bg-accent/20">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-[15px] font-bold tracking-tight text-slate-50">
                  BreachLab
                </span>
                <span className="text-[9px] font-mono tracking-[0.14em] text-slate-500 uppercase">
                  attack awareness range
                </span>
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1 h-16" aria-label="Primary">
              {primaryNavItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center h-16 px-3 text-[13px] font-medium whitespace-nowrap transition-colors border-b-2 ${
                      active
                        ? "text-slate-50 border-accent"
                        : "text-slate-400 border-transparent hover:text-slate-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="relative h-16 flex items-center">
                <button
                  type="button"
                  onClick={() => setToolsOpen((v) => !v)}
                  aria-expanded={toolsOpen}
                  className={`flex items-center gap-1 px-3 h-16 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                    isToolsActive || toolsOpen
                      ? "text-slate-50 border-accent"
                      : "text-slate-400 border-transparent hover:text-slate-100"
                  }`}
                >
                  Tools &amp; Admin
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${toolsOpen ? "rotate-180" : ""}`} />
                </button>
                {toolsOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setToolsOpen(false)} />
                    <div className="absolute left-0 top-full mt-1 w-60 rounded-xl border border-slate-800 bg-slate-950 p-1.5 shadow-2xl shadow-black/50 z-40">
                      {toolsNavItems.map((item) => {
                        const Icon = item.icon;
                        const active = pathname.startsWith(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setToolsOpen(false)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                              active
                                ? "bg-accent-soft text-accent"
                                : "text-slate-300 hover:bg-slate-900 hover:text-white"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            {item.label}
                          </Link>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-md bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs whitespace-nowrap">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" aria-hidden />
                  <span className="text-slate-200 font-medium max-w-[130px] truncate">{user.name}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-400 uppercase text-[9.5px] font-semibold tracking-wider">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-800 bg-slate-900 text-slate-400 text-xs font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" aria-hidden />
                  Guest sandbox
                </span>
                <button
                  onClick={() => setModalOpen(true)}
                  className="btn btn-primary px-3 py-1.5 text-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </button>
              </div>
            )}
          </div>
        </div>
        {mobileOpen && (
          <nav className="lg:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 grid grid-cols-2 gap-1.5" aria-label="Mobile">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? "bg-accent-soft text-accent border border-accent/25"
                      : "text-slate-300 bg-slate-900/60 hover:bg-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Join BreachLab"
          onKeyDown={(e) => {
            if (e.key === "Escape") setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl shadow-black/60 animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="eyebrow">Access</p>
                <h2 className="text-lg font-bold text-slate-100">Join BreachLab</h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 mb-4 text-xs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authTab === "username"}
                onClick={() => {
                  setAuthTab("username");
                  setError("");
                }}
                className={`py-1.5 rounded-md font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                  authTab === "username"
                    ? "bg-accent text-accent-ink"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Wifi className="h-3.5 w-3.5" />
                Username (LAN)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === "password"}
                onClick={() => {
                  setAuthTab("password");
                  setError("");
                }}
                className={`py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
                  authTab === "password"
                    ? "bg-accent text-accent-ink"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Staff / Admin
              </button>
            </div>

            {authTab === "username" ? (
              <form onSubmit={handleUsernameLogin} className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  No password needed. Enter your name or nickname to join quizzes
                  and track your score on the classroom leaderboard.
                </p>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={lanUsername}
                    onChange={(e) => setLanUsername(e.target.value)}
                    placeholder="e.g., Sam_Class10"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Class / Team (optional)</label>
                  <input
                    type="text"
                    value={lanGroup}
                    onChange={(e) => setLanGroup(e.target.value)}
                    placeholder="e.g., Grade 10A or Security Team"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-accent"
                  />
                </div>
                {error && <p className="text-xs text-rose-400">{error}</p>}
                <button type="submit" disabled={loading} className="btn btn-primary w-full py-2 disabled:opacity-50">
                  {loading ? "Joining..." : "Join Quiz & Simulator"}
                </button>
              </form>
            ) : (
              <>
                <div className="mb-5">
                  <p className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Demo accounts
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ["Org Admin", "admin@breachlab.local", "Admin123!"],
                        ["Instructor", "instructor@breachlab.local", "Instructor123!"],
                        ["Learner", "learner@breachlab.local", "Learner123!"],
                      ] as const
                    ).map(([label, mail, pass]) => (
                      <button
                        key={label}
                        type="button"
                        disabled={loading}
                        onClick={() => handleLogin(mail, pass)}
                        className="btn btn-ghost px-2.5 py-2 text-xs font-medium"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLogin(email, password);
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@breachlab.local"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-accent"
                    />
                  </div>
                  {error && <p className="text-xs text-rose-400">{error}</p>}
                  <button type="submit" disabled={loading} className="btn btn-primary w-full py-2 disabled:opacity-50">
                    {loading ? "Signing in..." : "Sign in"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

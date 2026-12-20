"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ShieldAlert,
  MailWarning,
  BookOpen,
  BarChart3,
  Wrench,
  LogIn,
  LogOut,
  UserCheck,
  X,
  Send,
  SearchCheck,
  Settings,
  Menu,
  Swords,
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
    { href: "/", label: "Overview", icon: ShieldAlert },
    { href: "/lab", label: "Attack Lab", icon: Swords },
    { href: "/simulator", label: "Simulator", icon: MailWarning },
    { href: "/training", label: "Training", icon: BookOpen },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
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
  const isToolsActive = toolsNavItems.some((item) =>
    pathname.startsWith(item.href)
  );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 font-semibold tracking-tight text-slate-100"
            >
              <span className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <span>BreachLab</span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                );
              })}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setToolsOpen((v) => !v)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isToolsActive || toolsOpen
                      ? "bg-slate-800 text-slate-100 border border-slate-700"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-900"
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Tools &amp; Admin
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
                {toolsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setToolsOpen(false)}
                    />
                    <div className="absolute left-0 top-full mt-2 w-56 rounded-xl border border-slate-800 bg-slate-950 p-1.5 shadow-2xl z-40">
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
                                ? "bg-emerald-500/15 text-emerald-300"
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
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs whitespace-nowrap">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span className="text-slate-200 font-medium max-w-[130px] truncate">{user.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 uppercase text-[10px] font-semibold">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-medium">
                  Guest Sandbox Mode
                </span>
                <button
                  onClick={() => setModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
              </div>
            )}
          </div>
        </div>
        {mobileOpen && (
          <nav className="lg:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium ${
                    active
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "text-slate-300 bg-slate-900/60"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-100">
                Join BreachLab
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 mb-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("username");
                  setError("");
                }}
                className={`py-1.5 rounded-md font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  authTab === "username"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Wifi className="h-3.5 w-3.5" />
                Username (LAN)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("password");
                  setError("");
                }}
                className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                  authTab === "password"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Staff / Admin
              </button>
            </div>

            {authTab === "username" ? (
              <form onSubmit={handleUsernameLogin} className="space-y-3">
                <p className="text-xs text-slate-400">
                  No password needed! Enter your name or nickname to join quizzes
                  and track your score on the classroom leaderboard.
                </p>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={lanUsername}
                    onChange={(e) => setLanUsername(e.target.value)}
                    placeholder="e.g., Sam_Class10"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Class / Team (Optional)
                  </label>
                  <input
                    type="text"
                    value={lanGroup}
                    onChange={(e) => setLanGroup(e.target.value)}
                    placeholder="e.g., Grade 10A or Security Team"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {error && <p className="text-xs text-rose-400">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Joining..." : "Join Quiz & Simulator"}
                </button>
              </form>
            ) : (
              <>
                <div className="mb-5">
                  <p className="text-xs text-slate-400 mb-2 font-medium uppercase tracking-wider">
                    Quick Demo Accounts
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleLogin("admin@breachlab.local", "Admin123!")}
                      className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 font-medium cursor-pointer"
                    >
                      Org Admin
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        handleLogin("instructor@breachlab.local", "Instructor123!")
                      }
                      className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 font-medium cursor-pointer"
                    >
                      Instructor
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        handleLogin("learner@breachlab.local", "Learner123!")
                      }
                      className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 font-medium cursor-pointer"
                    >
                      Learner
                    </button>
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
                    <label className="block text-xs text-slate-400 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@breachlab.local"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  {error && <p className="text-xs text-rose-400">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    {loading ? "Signing in..." : "Sign In"}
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

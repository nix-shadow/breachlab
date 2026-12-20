"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Lock, Save } from "lucide-react";

export default function SettingsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [metadataOnly, setMetadataOnly] = useState(true);
  const [allowCustomSmtp, setAllowCustomSmtp] = useState(false);
  const [domainsText, setDomainsText] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const syncAll = () => {
      Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/settings", { cache: "no-store" }).then((r) => r.json()),
      ]).then(([me, settings]) => {
        setRole(me.user?.role ?? null);
        setMetadataOnly(Boolean(settings.metadataOnlyCredentials));
        setAllowCustomSmtp(Boolean(settings.allowCustomSmtp));
        setDomainsText((settings.allowedDomains ?? []).join("\n"));
        setLoading(false);
      });
    };
    syncAll();
    window.addEventListener("breachlab-auth-changed", syncAll);
    return () => window.removeEventListener("breachlab-auth-changed", syncAll);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const allowedDomains = domainsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        metadataOnlyCredentials: metadataOnly,
        allowCustomSmtp,
        allowedDomains,
      }),
    });
    if (res.ok) setMsg("Safety policy settings saved.");
    else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error || "Failed to save settings.");
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading safety policies...
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-emerald-400" />
          Safety Policies &amp; Delivery Guardrails
        </h1>
        <p className="text-sm text-slate-400">
          Configure metadata-only credential capture, isolated-lab SMTP relays,
          and allowed target domains.
        </p>
      </div>

      {role !== "admin" && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <Lock className="h-4 w-4 shrink-0" />
          Read-only view. Sign in as <strong>Org Admin</strong> to modify safety
          policies.
        </div>
      )}

      {msg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-5"
      >
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            disabled={role !== "admin"}
            checked={metadataOnly}
            onChange={(e) => setMetadataOnly(e.target.checked)}
            className="mt-1 rounded border-slate-700 accent-emerald-500"
          />
          <div>
            <p className="text-sm font-semibold text-slate-100">
              Metadata-Only Credential Logging (Recommended)
            </p>
            <p className="text-xs text-slate-400">
              Landing pages never store submitted usernames or passwords—only a
              boolean submission event and which fields were touched.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            disabled={role !== "admin"}
            checked={allowCustomSmtp}
            onChange={(e) => setAllowCustomSmtp(e.target.checked)}
            className="mt-1 rounded border-slate-700 accent-emerald-500"
          />
          <div>
            <p className="text-sm font-semibold text-slate-100">
              Allow Custom SMTP Relay (Isolated Lab Mode)
            </p>
            <p className="text-xs text-slate-400">
              When disabled, campaigns run strictly in Sandbox Preview mode with
              zero outbound email delivery.
            </p>
          </div>
        </label>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Allowlisted Recipient Domains (one per line)
          </label>
          <textarea
            rows={4}
            disabled={role !== "admin"}
            value={domainsText}
            onChange={(e) => setDomainsText(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-100"
          />
        </div>

        <button
          type="submit"
          disabled={role !== "admin"}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Save Safety Policy
        </button>
      </form>
    </div>
  );
}

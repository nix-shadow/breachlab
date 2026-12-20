"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Send,
  QrCode,
  Usb,
  Webhook,
  Mail,
  Lock,
  ExternalLink,
  Copy,
  Check,
  Printer,
  Swords,
  X,
} from "lucide-react";
import { QrCodeImage } from "@/components/QrCodeImage";
import { labUrlFor } from "@/lib/campaign-map";

interface TokenItem {
  token: string;
  targetLabel: string;
  openedAt: string | null;
  submittedAt: string | null;
}

interface CampaignItem {
  id: string;
  name: string;
  channel: "email" | "webhook" | "qr" | "usb";
  mode: string;
  status: string;
  targetCount: number;
  openedCount: number;
  submittedCount: number;
  scenarioTitle: string | null;
  tokens: TokenItem[];
}

export default function CampaignsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<"email" | "webhook" | "qr" | "usb">("qr");
  const [targetsText, setTargetsText] = useState("Lobby-Poster-01\nBreakroom-QR-02");
  const [msg, setMsg] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [asset, setAsset] = useState<{
    campaignName: string;
    channel: string;
    token: string;
    targetLabel: string;
  } | null>(null);

  async function refresh() {
    const res = await fetch("/api/campaigns", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns ?? []);
    }
  }

  useEffect(() => {
    const syncAuth = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((me) => {
          const userRole = me.user?.role ?? null;
          setRole(userRole);
          if (userRole === "admin" || userRole === "instructor") {
            void refresh().finally(() => setLoading(false));
          } else {
            setCampaigns([]);
            setLoading(false);
          }
        });
    };
    syncAuth();
    window.addEventListener("sentinel-auth-changed", syncAuth);
    return () => window.removeEventListener("sentinel-auth-changed", syncAuth);
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading campaign manager...
      </div>
    );
  }

  if (role !== "admin" && role !== "instructor") {
    return (
      <div className="max-w-lg mx-auto rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-slate-100">
          Instructor or Org Admin Required
        </h1>
        <p className="text-sm text-slate-400">
          Click <strong>Sign In</strong> in the top bar and select{" "}
          <strong>Org Admin</strong> or <strong>Instructor</strong> to launch
          campaigns, QR-code (Quishing) tokens, and USB-drop simulations.
        </p>
      </div>
    );
  }

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const targets = targetsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        channel,
        mode: channel === "webhook" ? "webhook" : "sandbox",
        targets,
      }),
    });
    if (res.ok) {
      setMsg("Campaign created with unique tracking tokens!");
      setName("");
      await refresh();
    } else {
      const err = await res.json().catch(() => ({}));
      setMsg(err.error || "Failed to create campaign");
    }
  }

  const chIcon = (ch: string) => {
    if (ch === "qr") return <QrCode className="h-4 w-4 text-amber-400" />;
    if (ch === "usb") return <Usb className="h-4 w-4 text-rose-400" />;
    if (ch === "webhook") return <Webhook className="h-4 w-4 text-cyan-400" />;
    return <Mail className="h-4 w-4 text-emerald-400" />;
  };

  const assetUrl = asset
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/l/${asset.token}`
    : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 flex items-center gap-2">
          <Send className="h-6 w-6 text-emerald-400" />
          Campaign Manager &amp; Multi-Channel Tokens
        </h1>
        <p className="text-sm text-slate-400">
          Generate safe Sandbox Email, Webhook, QR-Code (Quishing), and USB-Drop
          tracking tokens linked to metadata-only landing pages.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {msg}
        </div>
      )}

      <form
        onSubmit={createCampaign}
        className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">
              Campaign Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q4 Lobby Quishing Awareness Drill"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Channel</label>
            <select
              value={channel}
              onChange={(e) =>
                setChannel(
                  e.target.value as "email" | "webhook" | "qr" | "usb"
                )
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="qr">QR Code (Quishing)</option>
              <option value="usb">USB Drop / Physical</option>
              <option value="email">Email (Sandbox)</option>
              <option value="webhook">Webhook Dispatch</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">
            Target Labels or Email Addresses (one per line)
          </label>
          <textarea
            rows={3}
            required
            value={targetsText}
            onChange={(e) => setTargetsText(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-100"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
        >
          <Send className="h-4 w-4" />
          Launch Campaign &amp; Generate Tokens
        </button>
      </form>

      <div className="space-y-4">
        {campaigns.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {chIcon(c.channel)}
                <h2 className="font-semibold text-slate-100">{c.name}</h2>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] uppercase font-semibold">
                  {c.channel}
                </span>
                <Link
                  href={labUrlFor({ name: c.name, scenarioTitle: c.scenarioTitle, channel: c.channel })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                  title="Open the mapped attack chain in the Lab at its decision point"
                >
                  <Swords className="h-3 w-3" /> Open in Attack Lab
                </Link>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span>Targets: {c.targetCount}</span>
                <span>Opened: {c.openedCount}</span>
                <span className="text-amber-300">
                  Submitted: {c.submittedCount}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {c.tokens.map((t) => {
                const path = `/l/${t.token}`;
                return (
                  <div
                    key={t.token}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                  >
                    <div className="truncate">
                      <span className="font-medium text-slate-200">
                        {t.targetLabel}
                      </span>
                      <div className="text-[11px] font-mono text-slate-500">
                        {path}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(
                            `${window.location.origin}${path}`
                          );
                          setCopiedToken(t.token);
                          window.setTimeout(() => setCopiedToken(null), 1500);
                        }}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="Copy landing link"
                      >
                        {copiedToken === t.token ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAsset({
                            campaignName: c.name,
                            channel: c.channel,
                            token: t.token,
                            targetLabel: t.targetLabel,
                          })
                        }
                        className="p-1.5 rounded bg-slate-800 hover:bg-amber-600 text-slate-300 cursor-pointer"
                        title="Printable lure asset (QR poster / USB label / header card)"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        href={path}
                        className="p-1.5 rounded bg-slate-800 hover:bg-cyan-600 text-slate-300"
                        title="Open safe landing page"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {asset && asset.campaignName === c.name && (
              <div className="rounded-xl border border-amber-500/40 bg-slate-950/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <p className="text-xs font-semibold text-amber-200">
                    Printable asset — {asset.targetLabel} ({asset.channel})
                  </p>
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => { void navigator.clipboard.writeText(assetUrl); }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy link
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print asset
                    </button>
                    <button
                      type="button"
                      onClick={() => setAsset(null)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      title="Close assets"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="print-asset">
                  {asset.channel === "qr" ? (
                    <div className="mx-auto max-w-sm bg-white text-slate-900 rounded-xl p-5 text-center space-y-3 shadow">
                      <p className="text-base font-black tracking-tight">{c.name}</p>
                      <p className="text-xs text-slate-600">Scan to connect — fast guest Wi-Fi, no password needed</p>
                      <div className="flex justify-center">
                        <QrCodeImage value={assetUrl} size={210} />
                      </div>
                      <p className="font-mono text-[9px] text-slate-500 break-all">{assetUrl}</p>
                      <p className="rounded bg-amber-400 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wide">
                        SentinelSim training asset • metadata-only tracking • ends …{asset.token.slice(-6)}
                      </p>
                    </div>
                  ) : asset.channel === "usb" ? (
                    <div className="mx-auto max-w-sm space-y-3">
                      <div className="rounded-xl border-2 border-slate-600 bg-slate-900 p-5 text-center space-y-2 shadow">
                        <Usb className="h-8 w-8 mx-auto text-amber-300" />
                        <p className="text-lg font-black text-slate-100">CONFIDENTIAL</p>
                        <p className="text-sm font-bold text-slate-200">Q4 Salaries 2026 — Bonus List</p>
                        <p className="text-[11px] text-slate-400">HR review copy — please return to HR if found</p>
                      </div>
                      <div className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
                        <p className="font-mono text-[10px] text-slate-400 break-all">Tracking: {assetUrl}</p>
                        <p className="text-[9.5px] font-bold uppercase tracking-wide text-amber-300 pt-1">
                          SentinelSim training asset — instructors: log every found drive, never plug into production machines
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mx-auto max-w-md rounded-xl border border-slate-700 bg-white text-slate-900 p-4 font-mono text-[11px] leading-relaxed shadow">
                      <p><span className="text-slate-500">From:</span> IT Security &lt;it-alerts@company-support.example&gt;</p>
                      <p><span className="text-slate-500">Subject:</span> {c.name}</p>
                      <p><span className="text-slate-500">Link:</span> {assetUrl}</p>
                      <p className="pt-2 font-sans text-[11px] text-slate-600">
                        Action required within 24 hours. (SentinelSim training message — metadata-only tracking, token …{asset.token.slice(-6)})
                      </p>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 print:hidden">
                  Instructors: print/post this asset for the exercise. Scanning/opening
                  reaches the same safe metadata-only landing page; then debrief with
                  Open in Attack Lab above.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

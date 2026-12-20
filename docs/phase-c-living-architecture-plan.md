# Phase C — Living Architecture: User ↔ Server ↔ Attacker, Packet-by-Packet

Status: **APPROVED (all 12 chains) — IMPLEMENTED 2026-12-20, browser-verified**
Date: 2026-12-20
Prerequisites: Phase A realistic phases (`docs/realistic-attack-path-plan.md`),
Phase B multi-gate choices + SOC console (`docs/phase-b-consequences-plan.md`).

## 1. Problem (evidence from current code)

- `src/components/AttackFlowCanvas.tsx` draws one horizontal chain of generic
  circles (Skull/Server/Shield/Laptop/Globe/KeyRound/Cloud/Database). It shows
  *attack direction*, not *how the system normally works*: there is no browser,
  DNS resolver, mail server/gateway, web-app server, load balancer, or database
  as distinct machines, and no notion of user device vs. server vs. internet.
- Packets are a single dot looping one edge (`animateMotion`, 1.2s). There is no
  request lifecycle: no DNS lookup → TCP handshake → TLS ClientHello/cert →
  HTTP request → server-side processing (app → DB query) → `Set-Cookie` →
  response. Learners cannot see *where* the attacker inserts themselves into a
  normally-working app (AiTM proxy between browser and IdP; SQL payload inside
  the POST body; macro spawning PowerShell on the endpoint; consent token
  exchange IdP → attacker callback → Graph API).
- `VictimScene` shows the victim's screen; `AttackerTerminal` shows the
  attacker's commands; nothing shows the *machines and wires between them*.

## 2. Research basis

Interactive protocol teaching (Protocol Explorer, Packet Journey, Network
Explorer, "life of a request" simulations) consistently uses the same recipe:
a device/network diagram (client, router, DNS resolver, server), packets
animated along wires step-by-step, a synced packet list/inspector, and the
canonical request lifecycle — (1) type URL, (2) DNS resolve, (3) TCP SYN/
SYN-ACK/ACK, (4) TLS ClientHello → ServerHello + certificate validation,
(5) HTTP request through edge/load balancer to app server, (6) app queries
cache/database, (7) response + `Set-Cookie` session, browser stores cookie
and renders. Normal-vs-broken/attacked comparison is the teaching payload.

## 3. Target experience — "Architecture view" in Attack Lab

New primary lab view (toggle: **Architecture | Flow**, Flow = today's canvas):

- **Three zones** on one SVG stage: `ATTACKER INFRASTRUCTURE` | `NETWORK / INTERNET`
  | `USER + ENTERPRISE SERVERS`. Each chain gets its real machines with proper
  Lucide icons and labels/sublabels (IP/hostnames):
  - Web/IdP chains: User Laptop/AppWindow browser → DNS resolver → (rogue AP /
    AiTM proxy) → Load Balancer → Web App Server → Database; IdP (KeyRound);
    Attacker VPS/C2.
  - Mail chains: User Mail Client → Mail Gateway (ShieldCheck, SPF/DKIM/DMARC)
    → Mail Server (Mail) → Attacker SMTP Relay; DNS.
  - Endpoint chains: User PC (Word/browser) → EDR shield → File Server/Shares;
    Attacker C2; USB device where relevant.
  - Mobile/social: Phone (Smartphone) → push/IdP/VPN gateway; Game platform
    servers; attacker bot account.
- **Packet journey per phase**: each phase's `packetPattern` expands into
  micro-steps (DNS query → DNS answer → TCP SYN → SYN-ACK → TLS ClientHello
  (SNI=…) → certificate → HTTP POST /login → app server → DB query → 200 +
  `Set-Cookie`). A packet chip travels the actual wire for the active micro-step
  (cycling while the phase plays; frozen on the malicious packet at choice
  gates / when blocked). `PacketJourney` strip lists every micro-step with
  src→dst, port, and plain-English detail, synced highlight.
- **Normal vs Attack**: PacketJourney toggle. *Normal* shows the benign version
  of the same request (real IdP cert validated, prepared SQL at DB, DMARC pass
  at gateway, HttpOnly cookie stored) in green; *Attack* (default) shows where
  the phase hijacks it in red. This is the "how does an app normally work" lesson
  embedded in every phase.
- **Component inspector**: click any machine icon → card with what it does in a
  normal app, and how this phase abuses it (e.g. Database: "Stores users;
  injected `' OR '1'='1'` turns your login input into SQL the DB obeys";
  AiTM Proxy: "Rewrites the real IdP page byte-for-byte; steals Set-Cookie").
  Processing components pulse on their micro-step (DB flashes on query,
  gateway flashes on DMARC check).
- Existing systems keep working per-view: PhaseTimeline, choice gates,
  shields (shield components correspond to defense nodes), SOC console,
  packet drawer, terminal, victim scene, narration/SFX, Wave mode.
  Shields in Architecture view are drawn as the gateway/EDR/IdP-policy
  components themselves — arming a shield highlights that component green and
  terminates the attack packet there (blocked flow already computed in lab).

## 4. Per-chain topologies (12)

| Chain | Machines (zones) |
|---|---|
| kc-smtp-phish | User PC+Outlook • DNS • Mail Gateway(Shield) • Mail Server • Attacker Relay (Skull) |
| kc-aitm-proxy | User Browser • DNS • AiTM Proxy (Globe/Skull) • Real IdP • App Server • Database • Attacker Cookie Store |
| kc-oauth-consent | User Browser • Real IdP/Consent • Graph API (Cloud) • Mail/Files DB • Attacker Callback Server |
| kc-macro-ransomware | User PC (Word) • EDR (Shield) • File Server Shares • Internet • Attacker C2 |
| kc-mfa-fatigue | User PC • User Phone (push) • IdP • VPN Gateway • Attacker (leaked password) |
| kc-kids-coins | Kid Device/Game Chat • Game Platform Server • Scam Bot account |
| kc-basic-giveaway | Phone/Browser • URL Shortener • Fake Login Server (Attacker) • Real Discord (for contrast) |
| kc-arp-mitm | Victim PC • LAN Switch (Router) • Gateway • Internet Server • Attacker Laptop (same LAN) |
| kc-evil-twin | Phone • Rogue AP (Wifi/Skull) vs Real AP • Router/DHCP/DNS • Fake Portal • Real IdP |
| kc-sqli | Attacker curl/Browser • Load Balancer • Web App Server • Database (users) |
| kc-stored-xss | Attacker Browser • Web App Server • Database (comments) • Victim/Admin Browser |
| kc-usb-drop | User PC • USB BadUSB (Usb/Skull) • EDR (Shield) • LAN • Attacker C2 |

Shared builders (web/idp/mail/endpoint) keep definitions compact; per-chain
overrides set labels/IPs/abuse notes.

## 5. Exact files

**Created**
- `src/lib/topology.ts` — types (`ComponentKind`, `Zone`, `ComponentDef`,
  `MicroPacket`), 12 chain topologies via shared builders, `getTopo(chainId)`,
  `microStepsFor(chainId, meta, step)` (attack script by packetPattern, using
  step telemetry src/dst/ports + artifact), `normalStepsFor(chainId, meta, step)`
  (benign counterpart per pattern/category).
- `src/components/ArchitectureCanvas.tsx` — zoned SVG stage: components w/ icons
  (foreignObject Lucide), curved wires, zone labels, processing pulse on the
  active micro-step's target, packet chip `animateMotion` on active wire,
  shield components green when armed, click-to-inspect, blocked/breached states
  matching flow view. Exports `ComponentInspector` card in same file.
- `src/components/PacketJourney.tsx` — micro-step list (Attack | Normal toggle),
  synced active highlight, src→dst/port/detail per packet; owns the cycle timer
  (remount per phase via `key`, frozen prop at choice gates/blocks) and reports
  `onStepChange` so the canvas chip stays in sync.

**Modified**
- `src/app/lab/page.tsx` — view toggle state (`architecture` default |
  `flow`); `packetIdx` state fed by PacketJourney; `selectedComponent` state;
  render ArchitectureCanvas+PacketJourney (architecture) or existing
  AttackFlowCanvas (flow); shield arming passes enabled defenses into
  architecture view (component↔defense mapping from topology defs).
- `src/app/globals.css` — `.animate-component-pulse` keyframe for processing
  machines (respecting existing reduced-motion block).
- `src/lib/phases.ts` — only if needed: expose pattern→micro-step inputs already
  present (`packetPattern`, telemetry via step); expected **no change**.

**Unchanged**: DB schema/APIs (topology is static client data), simulator,
training, campaigns, CMS, analytics, auth/brand. `VictimScene`,
`AttackerTerminal`, `SocConsole`, `PhaseTimeline` untouched.

## 6. Rollout order

1. Engine + canvas + journey; flagship topologies: **AiTM** (browser→proxy→IdP→app→DB),
   **SMTP** (mail client→gateway→mail server), **SQLi** (browser→LB→app→DB).
   Browser-verify packet cycling, normal-vs-attack, inspector clicks.
2. Remaining 9 topologies (marketplace builders). Browser-verify each chain:
   topology renders, journey steps match phase pattern, choices/shields/SOC intact.
3. Polish: shield-component highlighting, blocked packet termination visual,
   reduced-motion check, mobile stacking (zones scroll horizontally <1024px).

## 6b. Post-implementation fix — transport-synced animation (2026-12-20, user screenshot report)

Bug: packet journey cycling, canvas SMIL chips, and terminal typing ran on their
own timers even when the lab was paused; Recon packets also routed through a
fallback component (long bogus wire). Fix: a single `playing` transport prop now
gates PacketJourney cycling, ArchitectureCanvas/AttackFlowCanvas SMIL
(`pauseAnimations()`), AttackerTerminal typing (ref-based, resumes mid-line),
and VictimScene phone buzz. Recon/Resource micro-scripts route via the real
middlebox role (DNS/gateway/proxy); canvas draws a temporary wire when a
phase's packet pair has no permanent wire. Pause freezes everything mid-step;
Play resumes; stepping while paused shows the new phase statically at packet 1.

## 7. Verification (AGENTS.md Rule 2)

`npm run lint` + `npx tsc --noEmit` + `npm run build`, then live browser test at
`http://localhost:3000/lab`: all 12 chains in Architecture view (packet chip moves,
journey highlights sync, Normal toggle green-path renders per chain category),
component inspector opens for ≥3 machine types, shield arm/blocked state,
choice-gate freeze, Flow view regression, Wave mode spot-check, LAN join +
simulator regression, zero new console errors, screenshots reviewed.

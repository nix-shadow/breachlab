# Phase G — Architecture View v2: Direction-Correct Packets, Clean Routing, App Walkthrough

Status: **APPROVED 2026-12-20 (Full v2 upgrade) — IMPLEMENTED, browser-verified**
Date: 2026-12-20
Builds on: Phase C (`docs/phase-c-living-architecture-plan.md`), Phase F.

## 1. Problems in the current architecture view (from code + screenshots)

1. Packets always travel wire.from → wire.to, even when the journey step is a
   *response* (e.g. DNS answer) or the reverse direction → the packet can move
   the wrong way visually.
2. Wires are naive quadratic curves between node centers: they cross straight
   through unrelated machines (screenshot: User Browser → DNS Resolver passes
   through Real IdP), and there are no arrowheads or wire labels.
3. The packet is a bare dot: no protocol badge, no label of what is on the wire.
4. No legend, no zone counts; shield/attacker/defender color semantics are only
   in tooltips.
5. No "how does this app normally work" walkthrough: the learner meets the
   attack first, before seeing the benign request lifecycle the attack corrupts.
6. Accessibility: machines are mouse-only `<g>` elements (no tabIndex/Enter),
   packet list rows lack a labelled list role.

## 2. v2 upgrades

**A. Packet rendering (direction + identity)**
- Journey step `fromId → toId` decides packet direction; wire path is built in
  that direction (request = cyan, response = emerald).
- Packet chip = rounded badge with protocol text (DNS/TLS/HTTP/POST/Set-Cookie…)
  riding the wire + 2 fading trail dots (SMIL, pause-aware as today).
- Arrowhead markers on every wire showing flow direction of the active packet.
- Active wire gets a floating label (e.g. "TLS ClientHello") near its midpoint.

**B. Routing**
- Obstacle-aware routing: for each wire, if the straight midpoint passes within
  ~40px of another component center, offset the control point perpendicular
  until clear (deterministic; no overlap for the 12 topologies).
- Slight vertical lane offset per wire index so parallel wires (browser↔proxy,
  proxy↔IdP) don't overlap.

**C. Machine rendering**
- Node radius 30, icon 24px, name + mono sublabel below, role dot colored by
  zone; hover shows a quick-peek tooltip (`role` sentence, not just on click).
- Active/processing ring + pulse; shield armed = green ring; dimming removed
  while paused (dim only during playback of the active wire).
- Zone headers show component counts; legend row: Attacker (rose), Network
  (amber), Enterprise (cyan), Defense shield (emerald).

**D. "How this app normally works" walkthrough (new)**
- Button in the canvas header: normal lifecycle of the app on the SAME topology:
  DNS lookup → TCP handshake → TLS + cert validation → HTTP GET → load
  balancer → app server → cache/database query → 200 OK + Set-Cookie → browser
  renders. Category-aware templates: web/identity (`web`), mail (`smtp`),
  endpoint (`endpoint`), wireless/LAN (`network`), social (`social`).
- Cycles micro-steps like the attack journey; caption explains each; exit
  returns to the attack. Works with Play/Pause; no phase state changes, no
  scoring, no DB writes.

**E. Accessibility**
- Machines focusable (tabIndex 0) + Enter/Space opens inspector; aria-labels.
- Journey list `<ol>` labelled by phase; packet chip has aria-hidden (decorative).

## 3. Exact files

**Modified**
- `src/components/ArchitectureCanvas.tsx` — rewrite of rendering internals
  (routing, markers, labeled packet chip, legend, zone counts, hover peek,
  focusable nodes, dimming rule).
- `src/lib/topology.ts` — add `normalWalkthroughFor(topo, category)` (benign
  micro-step templates per category) + obstacle-aware routing helper
  `routeWire(from, to, obstacles, laneIndex)` (pure function, testable).
- `src/components/PacketJourney.tsx` — optional `modeOverride` ("walkthrough")
  header label and `walkthrough` prop (list of MicroPackets) so the same panel
  renders the app walkthrough; keep Attack/Normal toggle untouched otherwise.
- `src/app/lab/page.tsx` — `walkthrough` state + header button, pass to canvas
  and journey; ensure transport pause applies; no analytics/DB changes.
- `src/app/globals.css` — `.animate-packet-trail` (or reuse existing), hover
  transitions; respect reduced motion.

**Unchanged**: DB schema/APIs, auth, simulator, training, campaigns, CMS,
analytics, PhaseTimeline/SOC/X-Ray/Terminal/VictimScene semantics.

## 4. Verification (AGENTS.md Rule 2)

`npm run lint`, `npx tsc --noEmit`, `npm run build`; live browser at
http://localhost:3000/lab across all 12 chains: packet direction matches the
journey step (request vs response), no wire crosses a node circle in the
flagship 3 (AiTM, SMTP, SQLi) and spot-check others, walkthrough cycles the
benign lifecycle with captions for web/mail/endpoint/wireless/social chains,
Play/Pause freezes everything (Phase C regression), keyboard Enter on a machine
opens the inspector, zero new console errors, screenshots reviewed.

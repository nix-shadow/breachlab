# Phase E — Payload X-Ray: Click a Packet, See What the Attacker Sent

Status: **APPROVED 2026-12-20 (Lab + Simulator) — IMPLEMENTED, browser-verified**
Prerequisites: Phase A phases, Phase B choices/SOC, Phase C architecture/packets, Phase D deep links.

## Concept

Clicking any packet (Packet Journey row, architecture packet chip, or the
artifact in the inspector) opens **Payload X-Ray**: what the attacker actually
sent at that phase, in three tabs:

1. **Victim view** — the lure as rendered (existing `VictimScene` device mock).
2. **Embedded contents** — delivery envelope (From/Reply-To, SMTP envelope,
   SPF/DKIM/DMARC, TLS issuer/SNI, device descriptors, push metadata),
   every embedded link/attachment/script/scope decoded (display text vs actual
   destination), and embedded code (macro VBA, XSS payload, SQL payload,
   BadUSB keystrokes, OAuth authorize URL params) — simulated/redacted,
   never navigable to real external targets.
3. **Deception anatomy** — numbered callouts: technique, why it works on the
   victim, and the tell to spot.

## Exact files

**Created**
- `src/lib/payloads.ts` — `PayloadSpec` type + `payloadFor(chain, meta, step)`
  (lab; kind templates by scene/pattern: email, fake-login, consent,
  macro-doc, chat-dm, push, usb-files, web-form, network-frames, generic prep)
  and `payloadForScenario(scenario)` (simulator; from payload fields +
  `redFlags`). Embeds/deception derived from existing artifact text, topology
  telemetry, and per-chain deception templates. No DB/API changes.
- `src/components/PayloadInspector.tsx` — right-side drawer (backdrop/X/Esc
  close) with Victim / Embedded / Anatomy tabs; renders `VictimScene`,
  envelope rows, embed cards (URLs as inert mono text), redacted code block.

**Modified**
- `src/components/PacketJourney.tsx` — optional `onInspectPacket(idx)`; rows
  become clickable (cursor/title), active-row semantics unchanged.
- `src/components/ArchitectureCanvas.tsx` — optional `onInspectPacket`;
  packet-chip groups (wire + temp fallback) clickable with pointer cursor.
- `src/app/lab/page.tsx` — `payloadView {phaseIdx, packetIdx} | null` state
  (snapshot at open time), drawer render, "Inspect payload contents" button
  under the inspector artifact; journey/chip handlers wired.
- `src/app/simulator/page.tsx` — debrief gets "View Payload X-Ray" button;
  drawer uses existing preview synthetic step/meta + `payloadForScenario`.

**Unchanged**: DB schema/APIs, auth, campaigns (assets already link here),
training/CMS content. All payload/code content stays simulated placeholders
consistent with existing artifact style.

## Verification

Lint + `tsc` + build; live browser: SMTP journey row click → drawer Embedded
tab shows envelope + actual link destination; OAuth anatomy shows genuine-domain
+ scope deception; macro code block shows VBA; simulator scenario → act →
debrief X-Ray opens with scenario embeds/redFlags; drawer closes (X/backdrop/Esc);
transport pause still holds with drawer open; zero new console errors.

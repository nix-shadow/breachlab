# Phase F — Cinematic Animation, Popups, Dual-Audience Explanation, Real Tools

Status: **APPROVED 2026-12-20 (Full Phase F) — IMPLEMENTED, browser-verified**
Audience: cybersecurity students (expert depth) + non-technical/normal students
(plain language), presented by an instructor — simulation-only but real-world faithful.

## Scope (all five items)

1. **Animation polish** — phase-transition fade-up wrappers; component fade-in
   stagger (opacity-only, SVG-safe); packet follower trails on the architecture
   chip; playing-state **spotlight dimming** of non-active machines; all existing
   Phase C transport semantics preserved (nothing moves unless Play).
2. **Popup system** — Payload X-Ray: slide-in entrance + Prev/Next packet
   navigation; phase **caption bar** (projector-readable: tactic + title +
   one-line simple explanation); **toast alerts** (shield armed, safe/risky
   choice, blocked, breached) auto-dismissing top-right.
3. **Dual-audience modes** — toolbar toggle **Simple ↔ Expert** (default Simple):
   Simple foregrounds VictimScene + captions + glossary, hides terminal/packet
   drawer/SOC/artifact inspector; Expert shows everything. **Glossary chips**
   per phase pattern (DNS, TLS, SPF/DKIM/DMARC, ARP, OAuth scope, session
   cookie, beacon/C2, HID…) with tap-to-open definition popup.
4. **Real tools named per phase** — `tools` on PhaseMeta: attacker tools
   (dig, arp-scan/ettercap, certbot, GoPhish, Evilginx2, sqlmap, VBA/PowerShell,
   shorteners…) paired with defender tools (Zeek, Wireshark/tcpdump, CT logs,
   Entra audit/KQL, Sysmon/EDR, DAI…). Rendered as chips in the terminal header
   and the packet inspector. Plus `simpleNarration` per phase (plain-language
   one-liner generated per pattern, chain-tweaked where needed).
5. **Presenter aids** — presenter mode (fixed bottom caption overlay; auxiliary
   panels hidden), keyboard shortcuts (Space play/pause, ←/→ step phase,
   ←/→ packet nav inside X-Ray, 1/2/3 speed, Esc), told via a hint line.

## Exact files

**Created**
- `src/lib/glossary.ts` — term definitions + per-pattern term lists.
- `src/components/CaptionBar.tsx` — inline/fixed caption strip component.

**Modified**
- `src/lib/phases.ts` — `PhaseMeta.simpleNarration?`, `tools?` (+ `ToolChip`),
  generated in `pushPhase` enrichment by pattern + chain-specific tool tweaks.
- `src/app/globals.css` — `fade-up`, `fade-in`, `drawer-in`, `toast-in` keyframes
  (inside existing reduced-motion guard where motion-based).
- `src/components/ArchitectureCanvas.tsx` — playing spotlight dimming, packet
  follower trails, component fade-in stagger, `onInspectPacket` unchanged.
- `src/components/AttackerTerminal.tsx` — optional `tools` chips row.
- `src/components/PayloadInspector.tsx` — drawer-in animation, optional
  prev/next packet buttons (`onPrevPacket`/`onNextPacket`/`hasPrev`/`hasNext`).
- `src/app/lab/page.tsx` — audience + presenter state, toasts, glossary popup
  state, keyboard shortcuts effect, conditional panel visibility, caption/
  glossary/toast rendering, tool chips in packet tab, X-Ray prev/next wiring,
  phase-transition wrapper keys.

**Unchanged**: DB/APIs, simulator quiz flow (X-Ray inherited from Phase E),
campaigns, training, CMS. Transport semantics from Phase C fix preserved.

## Verification

Lint + `tsc` + build; live browser: Simple default (no terminal/drawer/SOC,
caption + glossary chips visible) → Expert toggle reveals all; glossary popup
opens/closes; Play animates + Pause freezes (Phase C regression) in presenter
mode with fixed caption; Space/arrows/1-2-3 shortcuts work; safe choice fires
toast; tool chips show attacker+defender names (e.g. Evilginx2 / Wireshark);
X-Ray prev/next changes packet label; zero new console errors; screenshots reviewed.

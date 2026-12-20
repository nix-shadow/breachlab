# Design Overhaul Plan — De-slop the UI (BreachLab)

Status: **APPROVED (Range Ink) 2026-12-20 — IMPLEMENTED, browser-verified, pushed**
Method: `redesign-existing-projects` audit checklist applied to the actual code.

## 1. Audit findings (mapped to real code)

| # | Slop fingerprint | Where |
|---|---|---|
| 1 | Six competing accents: emerald, cyan, rose, amber, violet, sky all used for *decorative* emphasis | `Navbar.tsx`, `page.tsx`, `lab/page.tsx`, `simulator/page.tsx`, campaigns/cms/settings/analytics/join/certificate, `levels.ts` |
| 2 | Every surface is the same `rounded-xl border border-slate-800 bg-slate-900/xx` card | all pages |
| 3 | ALL-CAPS mono eyebrow labels on nearly every block | all pages |
| 4 | Generic equal grids: 5 equal level towers, 4 equal quick-link cards | `src/app/page.tsx` |
| 5 | Rainbow level badges (one hue per tier) | `src/lib/levels.ts`, `LevelSelectorBar.tsx` |
| 6 | No press states, inconsistent hover, no shared focus ring | all buttons |
| 7 | Flat surfaces, zero texture/depth, uniform radius | `globals.css` |
| 8 | Cluttered nav with multiple dropdown clusters | `Navbar.tsx` |
| 9 | No designed loading / empty / error states | simulator, analytics, campaigns, cms |

Kept: Lucide icons (standardize stroke), Geist font family, dark theme, all functionality.

## 2. Direction: one accent + semantic colors only

Rule: **accent = interaction** (buttons, links, active states). **Danger = attack/risk.**
**Success = defense/correct. Warning = caution.** Everything else neutral.

Three token layers in `globals.css` (`@theme`): ink neutrals, surface ladder,
and exactly one brand accent; the semantic trio only where meaning demands it.

Radius scale: 4 chips · 8 buttons/inputs · 12 panels · 16 hero only.
Shadows tinted to the background hue, low alpha; hairline inner border on glass.
Subtle grain overlay (SVG noise, ~3% opacity, pointer-events none).

## 3. Layout reorder

- **Navbar**: brand mark · 5 grouped links with active accent dot · right cluster
  (level chip, account). One dropdown ("Tools & Admin") instead of clusters.
- **Home** (`page.tsx`): hero 7/5 asymmetric (headline+CTAs left, live
  kill-chain preview panel right) → compact horizontal level rail (rows, not
  5 towers) → alternating capability bands with real UI panels (Lab / Simulator /
  Classroom LAN) → closing CTA. No 3-equal-cards rows.
- **All pages**: shared `PageHeader` pattern (eyebrow in accent, h1 tracking-tight
  sentence case, lede max 62ch, actions right-aligned).
- **Lab**: toolbar consolidated into labeled groups; architecture zone tints
  harmonized (attacker=danger tint, network=warning tint, servers=neutral/accent);
  packet colors stay semantic (attack=danger, request=accent, response=success).

## 4. Exact files

**Modified**
- `src/app/globals.css` — tokens, base typography, `.panel/.eyebrow/.btn*/.chip/.kbd/.stat`,
  grain, focus ring, reduced-motion kept.
- `src/app/layout.tsx` — metadata polish, skip-link, grain overlay, main container.
- `src/components/Navbar.tsx` — shell redesign.
- `src/app/page.tsx` — home reorder.
- `src/lib/levels.ts` + `src/components/LevelSelectorBar.tsx` + `LevelContext.tsx`(no)
  — sequential ramp: all tiers neutral with accent intensity, active tier accent.
- `src/app/lab/page.tsx` + `ArchitectureCanvas.tsx`, `PhaseTimeline.tsx`,
  `SocConsole.tsx`, `PacketJourney.tsx`, `PayloadInspector.tsx`, `VictimScene.tsx`,
  `AttackerTerminal.tsx`, `CaptionBar.tsx`, `PacketInspectorDrawer.tsx` —
  harmonize colors/classes, keep semantics + all behavior.
- `src/app/{simulator,training,training/[slug],analytics,join,certificate,campaigns,cms,settings,tools/analyzer,l/[token]}/page.tsx`
  — header/panel/button class adoption + state design.
- `src/lib/killchains.ts` / `phases.ts` / `topology.ts` / `payloads.ts` / `glossary.ts`
  — only color-class strings where they encode hue.
- `docs/*.md` unchanged.

**Created**
- `src/components/PageHeader.tsx` (if repeated enough to justify).

**Unchanged**: all functionality, APIs, DB, auth, tests.

## 5. Rollout order (per skill "fix priority")

1. Tokens + base + grain + focus ring (globals.css) → instant improvement.
2. Palette cleanup in shared components (levels, nav).
3. Navbar shell.
4. Home reorder.
5. Lab family harmonization.
6. Remaining pages + state design.
7. Final polish: typography scale, spacing rhythm, hover/press audit.

## 6. Verification (AGENTS.md Rule 2)

`npm run lint` + `npx tsc --noEmit` + `npm run build`, then live browser pass over
every route (`/`, `/lab`, `/simulator`, `/training`, `/training/[slug]`, `/analytics`,
`/join`, `/certificate`, `/campaigns`, `/cms`, `/settings`, `/tools/analyzer`,
`/l/[token]`) at desktop + narrow viewport: zero console errors, interactions still
work (lab play/pause, choices, X-Ray, walkthrough; simulator action; join login),
screenshots reviewed for palette consistency (no stray hue).

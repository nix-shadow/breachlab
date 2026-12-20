# Phase B — Consequential Choices, SOC Detection View, Persisted XP

Status: **APPROVED 2026-12-20 — implementing**
Prerequisite: realistic phase engine (`docs/realistic-attack-path-plan.md`, implemented).

## Scope (approved)

1. **Multi-gate lab choices** — a second victim/defender decision gate per chain
   (delivery gate stays; new gate at credential/action moment). Safe choice at
   gate 1 blocks the chain (existing `blockedAtStepIndex` logic), so gate 2 is
   only reachable after a risky first choice — real branching with existing engine.
2. **SOC detection view** — new `SocConsole` component: per-phase alert rows up to
   the current phase with the concrete log line (telemetry + artifact), status
   FIRING NOW / MISSED WINDOW / BLOCKED (+reason), click-to-jump to that phase.
3. **Persist choices + XP** — extend `POST /api/lab/event` outcomes with
   `choice_safe` / `choice_risky` (+ phaseId/phaseTitle/choiceLabel in metadata);
   lab logs every victim choice in Teach and Wave (Wave safe-choice replaces the
   old duplicate `blocked` log for choices; shield-arm Wave logging unchanged);
   teach-mode breach logged once when reached. Analytics XP then counts choices
   automatically via `simulation_events`. Fix personal-scope actor label bug:
   analytics loads only the session user (not just org-wide) so recent events show
   the real name/department instead of "Guest Sandbox".
4. **Simulator consequence preview** — reuse `VictimScene` in `/simulator` behind a
   "Preview click consequence" toggle (synthetic step/meta from the scenario
   payload; preview-only, no choice buttons). Quiz actions/debrief unchanged.

## Exact files

**Modified**
- `src/lib/phases.ts` — `ChainScript.extraGates?: {at:number; choices:VictimChoice[]}[]`;
  second gate authored for all 12 chains; `buildPhases` applies primary + extra
  gates by original-step index.
- `src/app/lab/page.tsx` — log choices (teach+wave) via extended API; log teach
  breach once; render `SocConsole` (between packet drawer and split console);
  Wave safe-choice no longer double-logs.
- `src/app/api/lab/event/route.ts` — zod: outcome enum += `choice_safe`/`choice_risky`,
  optional `phaseId`/`phaseTitle`/`choiceLabel`; map to
  `reported_phish`(correct)/`clicked_link`(incorrect); metadata
  `source:"attack_lab_phase_choice"`. No schema change.
- `src/app/api/analytics/route.ts` — load session user into `userMap` for personal
  scope (label fix only).
- `src/app/simulator/page.tsx` — preview toggle + synthetic `VictimScene` panel.

**Created**
- `src/components/SocConsole.tsx` — detection alert feed derived from
  steps/meta/current/blocked props (no new state).

**Unchanged**: DB schema/seed, auth, campaigns, CMS, training, scenarios API.

## Verification

`npm run lint` + `npx tsc --noEmit` + `npm run build`, then live browser test:
all 12 chains reach gate 1; risky gate-1 → gate 2 reachable on ≥3 flagship chains;
safe gate-1 blocks; SOC console statuses update; choice events appear in
`/analytics` with correct actor name + XP increases; simulator preview renders;
zero new console errors; LAN join regression.

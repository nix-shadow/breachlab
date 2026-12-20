# Phase D — Campaign Deep-Links + Printable Lure Assets

Status: **APPROVED 2026-12-20 — IMPLEMENTED, browser-verified** (AiTM proxy packet script detection fixed post-implementation: VPS/edge-auth sublabel check)
Prerequisites: Phase A/B/C lab realism, multi-gate choices, architecture view.

## Scope

1. **Lab deep links** — `/lab?chain=<id>&phase=<n>&autoplay=1&view=flow|architecture&wave=1&defense=<id>`
   parsed on mount in `src/app/lab/page.tsx` via `window.location` (no Suspense
   bailout on the static route). Validates chain id against `KILL_CHAINS`,
   clamps phase to the expanded phase count, arms a named defense if present,
   starts Wave mode if requested, autoplays (choice gates still pause playback).
2. **Shared mapping** — new `src/lib/campaign-map.ts`: campaign/scenario
   (name, scenarioTitle, channel) → lab chain by keyword rules
   (oauth/consent, aitm/proxy, mfa/push, macro/docm, wifi, sql, xss, usb,
   arp, kids/game-coin, short-link/nitro) with channel fallbacks
   (usb→kc-usb-drop, qr→kc-basic-giveaway, email/webhook→kc-smtp-phish).
   Target phase = first victim-choice gate of that chain (via `buildPhases`),
   so a traced click lands the learner exactly at the decision point.
   Exports `labTargetFor(...)` and `labUrlFor(...)`.
3. **Campaigns page** (`src/app/campaigns/page.tsx`):
   - Per-campaign **Open in Attack Lab** link (deep link above).
   - Per-token **Assets** panel: channel-appropriate printable asset —
     QR poster (real scannable QR via new `qrcode` dep, generated client-side
     to a data URL), USB drive label card, or email header card — plus token
     URL, copy button, and Print button (`@media print` isolates `.print-asset`).
4. **Landing page** (`src/app/l/[token]/page.tsx`): after submit debrief, add
   "Watch the Full Attack in the Lab" deep link (mapping from campaign name +
   channel) alongside the existing refresher-course link.

## Exact files

**Created**
- `src/lib/campaign-map.ts`
- `src/components/QrCodeImage.tsx` — `QRCode.toDataURL(value)` → `<img>`, falls
  back to mono URL text while generating/on error.

**Modified**
- `src/app/lab/page.tsx` — mount-only deep-link effect (ref-guarded).
- `src/app/campaigns/page.tsx` — lab link per campaign; assets panel per token.
- `src/app/l/[token]/page.tsx` — lab deep-link button on submitted view.
- `src/app/globals.css` — `@media print` rule isolating `.print-asset`.
- `package.json`/`package-lock.json` — `qrcode` + `@types/qrcode` (installed).

**Unchanged**: DB schema/APIs (mapping is client-side/static), auth, simulator,
training, CMS, analytics. Campaign creation API untouched.

## Verification

Lint + `tsc` + build; live browser: direct `/lab?chain=kc-aitm-proxy&phase=<gate>&autoplay=1`
lands on AiTM at gate phase and pauses at choice; invalid chain/phase params
fall back safely; Flow view param works; sign in as instructor → campaigns page
shows Open-in-Lab link + assets panel with a real QR image (scan-decodes to the
token URL — verified by decoding data URL presence/size, plus visual check);
create a QR campaign asset opens landing → submit → lab button navigates to the
mapped chain; zero new console errors.

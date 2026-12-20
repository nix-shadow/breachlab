# Realistic Attack Path Simulation — Implementation Plan

Status: **APPROVED (all 12 chains) — IMPLEMENTED 2026-12-20, browser-verified**
Implementation notes: phase expansion lives in new `src/lib/phases.ts` as an overlay
over the existing kill-chain steps (drop-in PacketSteps + rich meta), so
`src/lib/killchains.ts` content/guides are preserved rather than rewritten;
`src/lib/voice.ts` and the lab-event API were left unchanged (per-phase speech
narration already existed in lab; victim choices are client-side state).
Date: 2026-12-20

## 1. Problem (evidence from current code)

- `src/lib/killchains.ts`: 12 chains, 41 total steps (~3.4/chain). Each step is a single
  `from → to` hop with one packet label. No pre-attack phases exist.
- `src/lib/killchains.ts:getStepTelemetry()` returns generic telemetry keyed only by protocol
  (same src/dst/bytes for every SMTP step in every chain) — packets don't feel specific.
- `src/components/AttackFlowCanvas.tsx`: one animated dot travels one edge at a time.
  No handshakes (DNS lookup → TCP → TLS → HTTP), no bursts, no beaconing, no dwell time.
- `src/app/lab/page.tsx`: Play = advance stepIdx on a fixed timer. The victim never
  *does* anything (no click, no macro enable, no MFA approve, no consent accept) —
  the attack just happens to them. That is why it feels like a diagram, not an attack.
- Missing attacker-side reality entirely: no recon/OSINT, no infrastructure setup
  (lookalike domain + cert, Evilginx phishlet, rogue OAuth app registration,
  GoPhish-style lure crafting), no persistence, no discovery/lateral movement,
  no collection/exfiltration pacing.

## 2. Research basis (2026-12 web research)

- **MITRE ATT&CK**: 14 tactics in kill-chain order (Recon TA0043 → Resource Development
  TA0042 → Initial Access → Execution → Persistence → Privilege Escalation →
  Defense Evasion → Credential Access → Discovery → Lateral Movement → Collection →
  C2 TA0011 → Exfiltration → Impact). Lockheed chain: Recon → Weaponization → Delivery →
  Exploitation → Installation → C2 → Actions on Objectives. Real campaigns are
  non-linear; C2 runs throughout, not once at the end.
- **KnowBe4 / Cofense (2024–25)**: simulations must mimic real, current attack methods
  and be personalized (OSINT from LinkedIn/company site, real vendor names, manager
  names) or learners tune out. Multi-channel (email, SMS, voice, QR). Instant,
  specific debrief: exactly what was missed and where.
- **AiTM (Evilginx, MITRE T1557/S9003)**: attacker registers lookalike subdomain with
  valid Let's Encrypt cert, configures phishlet reverse-proxying the real IdP,
  rewrites URLs/headers, victim completes real MFA through the proxy, session cookie
  (`ESTSAUTHPERSISTENT`) captured and replayed — MFA never re-prompted. FIDO2 origin
  binding is the *only* break.
- **OAuth consent grant (T1528)**: attacker registers multi-tenant app in own tenant
  ("Doc Viewer"), requests `Mail.ReadWrite + Files.ReadWrite.All + offline_access`,
  lure points at the *genuine* `login.microsoftonline.com` authorize URL. Victim
  consents on the real Microsoft screen; attacker exchanges code → refresh token at
  their callback → silent Graph API exfil that survives password resets.
  Detection: Entra audit `Consent to application` + `Add service principal`;
  prevention: admin consent workflow / verified-publisher-only policy.
- **MITRE chain visualizers** (educational): tactic-column timeline, step-by-step
  reveal, earliest realistic SOC detection point highlighted, defender detection
  idea per technique, step back/forward/play/speed controls. We adopt this pattern.

## 3. Target experience (per chain, ~9–12 phases)

Phase strip across the top (MITRE tactic per phase), then three synced views:

1. **Attacker Terminal** — typed commands/output per phase (e.g. `dig MX`, certbot,
   evilginx phishlet config, `curl` the OAuth token endpoint, powershell beacon log).
   Typewriter animation, cursor, timestamps/dwell ("Day 0 09:14", "Day 3 02:11 beacon").
2. **Victim Scene** — device mock that *reacts*: Outlook inbox → hover reveals real URL →
   browser loads pixel-cloned IdP → MFA push arrives on phone mock → user (you, the
   learner) must choose: click / enable content / approve / accept consent /
   plug USB / enter creds. Wrong choice = chain proceeds; right choice (Report Phish,
   deny, check domain) = recorded + debrief at that chokepoint.
3. **Network Canvas** — multi-packet flows per phase: DNS query/response, TCP SYN,
   TLS ClientHello with SNI, HTTP POST, beacon jitter pattern, exfil chunking.
   Packet size ∝ bytes; blocked flows terminate at the shield with reason.

Every phase carries: MITRE tactic + technique ID, attacker goal, victim action
(choice point), defender detection opportunity ("earliest realistic detection"),
realistic artifact (full headers, Entra audit event, process tree
`winword→cmd→powershell`, Graph `GET /me/messages`), telemetry specific to that
step (IPs, ports, TLS issuer, byte counts, JA3-ish fingerprint), narration line,
and SFX cue (no external audio — Web Audio synth only, as today).

Defense shields become *chokepoint decisions* placed at the phase where they
actually intervene (DMARC at delivery, FIDO2 at auth, admin-consent at consent,
EDR at execution, number-matching at MFA) — arming one visibly reroutes/
terminates that phase's flow, with the real log line it would produce.

## 4. Per-chain realistic phase scripts (outline)

| Chain | Realistic phases added |
|---|---|
| SMTP Phish | OSINT (LinkedIn → exec names/IT wording) → lookalike domain + aged cert → lure crafting (GoPhish-style) → SMTP delivery → SPF/DKIM/DMARC check → inbox → click → credential POST → C2 harvest → BEC pivot (inbox rule) |
| AiTM Proxy | Attacker VPS + wildcard DNS + Let's Encrypt → phishlet load → lure SMS/email → TLS-valid lookalike → real IdP proxied → password+TOTP relayed live → `Set-Cookie` capture → cookie replay from attacker IP → FIDO2 block variant |
| OAuth Consent | Rogue app registration (own tenant) → scope selection → genuine MS authorize link → consent screen → code → callback token exchange → refresh-token persistence → silent Graph exfil → admin-consent block variant |
| Macro Ransomware | Macro doc crafted → delivery → user enables content (choice) → VBA spawns powershell → stage-2 fetch → persistence (Run key/scheduled task) → discovery → shadow-copy deletion → C2 beacon → encryption spread → impact |
| MFA Fatigue | Password breach reuse → push flood x15 (animated phone buzzing) → fake IT Slack DM (choice: approve?) → session granted → VPN/SSO pivot → number-matching block |
| Kids Game-Coin | Bot joins lobby → builds trust → free-coins lure → password ask + secrecy pressure → takeover → Privacy Shield variant (tell-an-adult) |
| Short-Link | Compromised creator account → bit.ly wrap → urgency timer page → credential harvest → spread to friends; URL-expander variant |
| ARP MITM | Join café LAN → gratuitous ARP poison both ways → ip_forward on → cleartext capture → session hijack; DAI/VPN variant |
| Evil-Twin Wi-Fi | Rogue AP stronger signal → auto-join → DNS hijack → fake captive portal → cred capture; no-auto-join/VPN variant |
| SQLi | Recon (quote probe) → error-based fingerprint → tautology payload → auth bypass → admin session → data dump; prepared-statement variant |
| Stored XSS | Account creation → payload in comment → stored in DB → admin views → script executes → `document.cookie` read → exfil; CSP/HttpOnly variant |
| USB Drop | Label lure → found & plugged (choice) → HID keystrokes inject powershell → reverse shell → LAN pivot; USB-control variant |

Newbie/basic chains keep language/scenes age-appropriate; advanced/insane keep
full technical artifacts. Wave Mode adapts: random chain auto-plays phases;
learner must arm the correct chokepoint shield *or* make the safe choice
before the phase completes.

## 5. Exact files

**Modified**
- `src/lib/killchains.ts` — schema adds per-step: `phase`/`tactic`, `scene`
  (victim device type), `attackerTerminal` lines, `victimChoice` (options +
  consequences), `detectionOpportunity`, `dwellLabel`, step-specific telemetry
  (replacing protocol-keyed generic map), `packets` hints. All 12 chains
  rewritten to 9–12 phases with MITRE mapping. Existing `guide` /
  `secureComparison` retained and aligned to new phases.
- `src/app/lab/page.tsx` — phase engine: dwell-typed terminal, victim-choice
  gating, scrub timeline, defense chokepoints, synced narration/SFX, Wave Mode.
- `src/components/AttackFlowCanvas.tsx` — handshake/burst/beacon packet motion,
  per-phase active lanes, blocked-flow termination animation.
- `src/lib/sfx.ts` — new cues: push buzz, macro-enable blip, beacon tick,
  consent accept, encryption ticks, shield block (existing), breach (existing).
- `src/lib/voice.ts` — commands: “next phase”, “arm shield”, “click link”,
  “deny”, mapped to lab choices (evaluated in lab, quiz simulator unchanged).
- `src/app/globals.css` — typewriter caret, packet-burst, beacon pulse,
  phone-buzz shake, encryption shimmer; `prefers-reduced-motion` respected.
- `src/app/api/lab/event/route.ts` — only if logging victim choices
  (add optional `choice` field; no DB schema change — reuse metadata JSON if present,
  otherwise skip).

**Created**
- `src/components/PhaseTimeline.tsx` — MITRE tactic strip, current/complete/blocked
  states, click-to-jump, detection-point marker.
- `src/components/VictimScene.tsx` — device mocks: email client, browser/IdP,
  phone MFA, Word macro dialog, OAuth consent screen, game chat, Wi-Fi captive
  portal, desktop USB prompt, SQL console, browser-XSS page. Choice buttons.
- `src/components/AttackerTerminal.tsx` — timestamped typewriter terminal.
- `src/components/PacketInspectorDrawer.tsx` — per-phase flow table
  (DNS/TLS/HTTP/SMTP detail + artifact), replacing the static telemetry chips.

**Unchanged**
- DB schema/seed, auth, `/join` LAN flow, `/simulator` quiz, campaigns, CMS,
  analytics (lab events keep posting chainId/outcome; XP/streak logic preserved).

## 6. Rollout order

1. Schema + PhaseTimeline + terminal + inspector skeleton; migrate **SMTP Phish**
   as flagship full-realism chain. Browser-verify.
2. VictimScene mocks for browser/IdP/phone/Word/OAuth; migrate **AiTM, OAuth,
   Macro, MFA Fatigue**. Browser-verify each.
3. Migrate remaining 8 chains (age-appropriate scenes). Browser-verify each.
4. Wave Mode + voice commands + SFX cues; fix lab `exhaustive-deps` warning en route.
5. Final: lint + `tsc` + `build` + full live browser pass on all 12 chains
   (play/step/scrub/choice/defense-block/speed/reset, zero console errors),
   LAN join regression, screenshots.

## 7. Constraints / risks

- Keep lab usable above-the-fold at 1280px and on LAN classroom devices:
  cap simultaneous animated packets; no external assets/fonts/audio.
- Narration stays browser TTS (+ existing cloud fallback); SFX Web Audio only.
- No real exploit code/instructions beyond published MITRE-level descriptions
  already in the app's guides — educational framing throughout.

## 8. Verification (per AGENTS.md Rule 2)

After implementation: `npm run lint`, `npx tsc --noEmit`, `npm run build`,
then live browser test at `http://localhost:3000/lab` for every chain +
`/join` username flow, zero console errors, screenshots reviewed.

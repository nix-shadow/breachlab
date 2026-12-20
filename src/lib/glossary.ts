/**
 * Plain-language glossary for non-technical audiences (Phase F).
 * Keyed by lowercase term id; per-pattern lists decide which chips show.
 */
export interface GlossaryTerm {
  id: string;
  label: string;
  short: string;
  detail: string;
}

export const GLOSSARY: Record<string, GlossaryTerm> = {
  dns: {
    id: "dns",
    label: "DNS",
    short: "The internet's phone book: turns names like company-sso.com into numeric addresses.",
    detail: "Your browser asks a DNS resolver 'where is this name?' first. Attackers abuse this with lookalike names and hijacked answers — which is why the real registrable domain matters.",
  },
  tcp: {
    id: "tcp",
    label: "TCP handshake",
    short: "A three-way 'hello, can you hear me?' before data flows reliably.",
    detail: "Client sends SYN, server replies SYN-ACK, client ACKs. It guarantees ordered delivery — and happens before any page or email content moves.",
  },
  tls: {
    id: "tls",
    label: "TLS / HTTPS certificate",
    short: "Encryption + an identity certificate for a website. The padlock.",
    detail: "TLS encrypts traffic and the certificate proves the server controls a domain. Attackers get free valid certificates too — so a padlock never proves the right owner.",
  },
  spf: {
    id: "spf",
    label: "SPF",
    short: "Email check 1: is this sending server allowed to send for this domain?",
    detail: "The domain publishes which IPs may send its mail. Forged mail from unauthorised servers gets SPF softfail/fail.",
  },
  dkim: {
    id: "dkim",
    label: "DKIM",
    short: "Email check 2: a cryptographic signature proving the message wasn't tampered with.",
    detail: "Legitimate senders sign mail with a private key; receivers verify with the public key in DNS. Forged mail usually has dkim=none.",
  },
  dmarc: {
    id: "dmarc",
    label: "DMARC",
    short: "Email check 3 + policy: do SPF/DKIM align with the visible From domain — and what to do on failure.",
    detail: "p=reject drops forged mail at the gateway. p=none only logs it — the gap attackers rely on.",
  },
  arp: {
    id: "arp",
    label: "ARP",
    short: "Old LAN protocol mapping IP addresses to machine addresses. No identity checks.",
    detail: "Any device on the segment can claim 'that IP is me' — ARP spoofing redirects traffic through the attacker. Switches counter it with DAI + DHCP snooping.",
  },
  oauth: {
    id: "oauth",
    label: "OAuth / consent",
    short: "Delegated access: an app asks permission to act as you, without your password.",
    detail: "Consent screens list scopes (what the app may do). Granting Mail.ReadWrite + offline_access hands a rogue app persistent access on Microsoft's own domain.",
  },
  scope: {
    id: "scope",
    label: "OAuth scope",
    short: "A permission like Mail.ReadWrite — what an approved app is allowed to do as you.",
    detail: "Innocent app names hide dangerous scopes. Always read the list: read/send/delete mail + stay-signed-in (offline_access) is a red-flag combination.",
  },
  token: {
    id: "token",
    label: "Token / refresh token",
    short: "A long-lived credential an app uses to keep accessing your account.",
    detail: "Refresh tokens survive password resets — only revoking the app grant evicts them. That's why illicit consent grants are so persistent.",
  },
  "session-cookie": {
    id: "session-cookie",
    label: "Session cookie",
    short: "The 'I'm logged in' pass your browser shows the server on every request.",
    detail: "Whoever holds a valid session cookie is treated as you — no password or MFA asked again. AiTM proxies steal it mid-login; HttpOnly + device binding defend it.",
  },
  mfa: {
    id: "mfa",
    label: "MFA / 2FA",
    short: "A second proof beyond your password: push approval, code, or passkey.",
    detail: "Codes and simple pushes can be relayed or fatigued. Phishing-resistant passkeys (FIDO2) are cryptographically bound to the real site and can't be proxied.",
  },
  fido2: {
    id: "fido2",
    label: "FIDO2 / passkey",
    short: "Phishing-resistant sign-in bound to the exact website domain.",
    detail: "The browser refuses to sign a challenge for the wrong origin — so AiTM proxies and lookalike domains simply cannot use it.",
  },
  hid: {
    id: "hid",
    label: "HID / BadUSB",
    short: "USB devices like keyboards that computers trust instantly. BadUSB fakes one.",
    detail: "A BadUSB drive enumerates as a keyboard and types attacker commands at machine speed. Device allowlisting is the defence.",
  },
  beacon: {
    id: "beacon",
    label: "C2 beacon",
    short: "Infected machines 'phoning home' to the attacker at intervals for instructions.",
    detail: "Beacons use jittered timing to look human. Defenders hunt them with network telemetry (Zeek/Suricata) and EDR process trees.",
  },
  c2: {
    id: "c2",
    label: "C2 (command & control)",
    short: "The attacker's control server talking to compromised machines.",
    detail: "C2 runs throughout an intrusion: delivering payloads, receiving stolen data, issuing next steps.",
  },
  edr: {
    id: "edr",
    label: "EDR",
    short: "Endpoint detection software watching processes on PCs for malicious behaviour.",
    detail: "Modern EDR blocks behaviours (Office spawning PowerShell, shadow-copy deletion) rather than matching known files.",
  },
  macro: {
    id: "macro",
    label: "Macro",
    short: "Small program embedded in Office documents that runs when you enable content.",
    detail: "Attackers hide downloaders in documents dressed as invoices/bonus letters. Policy blocks internet-origin macros by default.",
  },
  gateway: {
    id: "gateway",
    label: "Mail gateway",
    short: "The security checkpoint every inbound email passes before reaching inboxes.",
    detail: "It checks SPF/DKIM/DMARC, rewrites links and quarantines failures — the machine DMARC p=reject arms.",
  },
  phishlet: {
    id: "phishlet",
    label: "Phishlet",
    short: "A ready-made configuration that turns a reverse proxy into a login-page clone.",
    detail: "Kits like Evilginx2 use phishlets to proxy the real IdP, rewrite its URLs/headers, and capture credentials, MFA and session cookies live.",
  },
};

export const TERMS_BY_PATTERN: Record<string, string[]> = {
  dns: ["dns", "arp"],
  tls: ["tls", "dns"],
  smtp: ["spf", "dkim", "dmarc", "gateway"],
  http: ["tls", "session-cookie", "mfa"],
  oauth: ["oauth", "scope", "token", "session-cookie"],
  exec: ["macro", "edr"],
  push: ["mfa", "fido2"],
  dm: ["mfa"],
  redirect: ["dns", "tls"],
  arp: ["arp", "tls"],
  beacon: ["beacon", "c2", "edr"],
  exfil: ["token", "c2"],
};

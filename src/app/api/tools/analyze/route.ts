import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const analyzeSchema = z.object({
  input: z.string().min(3).max(10000),
});

interface Finding {
  indicator: string;
  severity: "high" | "medium" | "low";
  points: number;
  explanation: string;
}

const RISKY_TLDS = [".ru", ".biz", ".zip", ".mov", ".tk", ".xyz", ".top", ".click"];
const URGENCY_WORDS = [
  "urgent",
  "immediately",
  "2 hours",
  "suspended",
  "verify now",
  "gift card",
  "enable macros",
  "wire transfer",
  "don't tell",
  "password",
];

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = analyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide raw email headers, a URL, or message text to analyze." },
      { status: 400 }
    );
  }

  const raw = parsed.data.input;
  const lower = raw.toLowerCase();
  const findings: Finding[] = [];

  // 1. SPF / DKIM / DMARC checks
  if (/spf\s*[:=]\s*(fail|softfail|none)/i.test(raw)) {
    findings.push({
      indicator: "SPF Authentication Failure / Missing",
      severity: "high",
      points: 30,
      explanation:
        "Sending server IP is not authorized by the domain's DNS SPF record.",
    });
  }
  if (/dkim\s*[:=]\s*(fail|none)/i.test(raw)) {
    findings.push({
      indicator: "DKIM Signature Missing or Invalid",
      severity: "medium",
      points: 20,
      explanation:
        "Email lacks a verified cryptographic DKIM signature from the claimed sender domain.",
    });
  }
  if (/dmarc\s*[:=]\s*(fail|none)/i.test(raw)) {
    findings.push({
      indicator: "DMARC Alignment Failed / None",
      severity: "high",
      points: 25,
      explanation:
        "The visible From domain does not align with SPF or DKIM authentication.",
    });
  }

  // 2. Punycode / IDN Homoglyph detection
  if (lower.includes("xn--") || /[^\x00-\x7F]/.test(raw)) {
    findings.push({
      indicator: "IDN Homoglyph / Punycode Characters Detected",
      severity: "high",
      points: 35,
      explanation:
        "Non-ASCII or punycode (xn--) characters can spoof trusted brands using visually identical letters.",
    });
  }

  // 3. Lookalike digit substitutions / subdomain spoofing
  if (/micr0soft|g00gle|app1e|paypa1|faceb00k/i.test(raw)) {
    findings.push({
      indicator: "Typosquatting / Character Substitution",
      severity: "high",
      points: 35,
      explanation:
        "Detected classic lookalike digit-for-letter substitution (e.g., '0' for 'o' or '1' for 'l').",
    });
  }

  // 4. Risky OAuth scopes
  if (/mail\.readwrite|files\.readwrite\.all|offline_access/i.test(raw)) {
    findings.push({
      indicator: "High-Privilege OAuth Scopes Requested",
      severity: "high",
      points: 40,
      explanation:
        "Illicit OAuth consent grants can hijack mailboxes and files without ever stealing a password.",
    });
  }

  // 5. IP-literal URL
  if (/https?:\/\/\d{1,3}(\.\d{1,3}){3}/i.test(raw)) {
    findings.push({
      indicator: "IP-Address URL Detected",
      severity: "medium",
      points: 25,
      explanation:
        "Legitimate services rarely direct users to sign in via a raw IP address.",
    });
  }

  // 6. Risky TLDs & Shorteners
  if (RISKY_TLDS.some((tld) => lower.includes(`${tld}/`) || lower.endsWith(tld) || lower.includes(`${tld} `))) {
    findings.push({
      indicator: "High-Risk TLD Pattern",
      severity: "medium",
      points: 20,
      explanation:
        "Domain uses a TLD frequently abused for throwaway phishing infrastructure.",
    });
  }
  if (/bit\.ly|tinyurl\.com|t\.co\/|rb\.gy/i.test(raw)) {
    findings.push({
      indicator: "URL Shortener Masks Real Destination",
      severity: "medium",
      points: 20,
      explanation:
        "Shortened links obscure the final landing domain until after the click.",
    });
  }

  // 7. Macro attachments
  if (/\.(docm|xlsm|pptm|exe|scr|js|vbs|hta)\b/i.test(raw)) {
    findings.push({
      indicator: "Executable or Macro-Enabled Attachment",
      severity: "high",
      points: 35,
      explanation:
        "Macro documents and script/executable extensions are common malware delivery vectors.",
    });
  }

  // 8. Urgency / social engineering language
  const matchedUrgency = URGENCY_WORDS.filter((w) => lower.includes(w));
  if (matchedUrgency.length > 0) {
    findings.push({
      indicator: `Urgency / Pretext Keywords (${matchedUrgency.slice(0, 3).join(", ")})`,
      severity: "medium",
      points: Math.min(25, matchedUrgency.length * 10),
      explanation:
        "Attackers apply time pressure or secrecy to discourage out-of-band verification.",
    });
  }

  const rawScore = findings.reduce((acc, f) => acc + f.points, 0);
  const riskScore = Math.min(100, rawScore);
  const verdict =
    riskScore >= 60 ? "High Risk (Likely Malicious)" : riskScore >= 25 ? "Suspicious (Verify Manually)" : "Low Risk (No Major Indicators)";

  return NextResponse.json({
    riskScore,
    verdict,
    findings:
      findings.length > 0
        ? findings
        : [
            {
              indicator: "No Known High-Risk Patterns Matched",
              severity: "low",
              points: 0,
              explanation:
                "Always still verify the sender domain and intent out-of-band when in doubt.",
            },
          ],
  });
}

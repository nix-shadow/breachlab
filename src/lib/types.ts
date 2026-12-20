export type ChannelType = "email" | "chat" | "url";
export type DifficultyLevel = "easy" | "medium" | "hard";

export interface EmailPayload {
  senderName: string;
  senderEmail: string;
  replyTo?: string;
  recipientEmail: string;
  subject: string;
  receivedAt: string;
  headers: {
    spf: "pass" | "fail" | "softfail" | "none";
    dkim: "pass" | "fail" | "none";
    dmarc: "pass" | "fail" | "none";
    returnPath: string;
    xOriginatingIp?: string;
  };
  bodyHtml: string;
  links?: Array<{ label: string; href: string; isCredentialForm?: boolean }>;
  attachments?: Array<{ name: string; size: string; mimeType: string }>;
}

export interface ChatPayload {
  platform: "Slack" | "Microsoft Teams" | "SMS";
  senderName: string;
  senderHandle: string;
  avatarInitials: string;
  isExternalBadge?: boolean;
  messages: Array<{
    sender: "them" | "system";
    text: string;
    timestamp: string;
  }>;
  promptActionLabel?: string;
}

export interface UrlPayload {
  displayUrl: string;
  actualUrl: string;
  punycodeWarning?: string;
  sslIssuer: string;
  pageTitle: string;
  brandSpoofed?: string;
  hasCredentialForm: boolean;
  bodySummary: string;
}

export interface RedFlag {
  indicator: string;
  explanation: string;
  severity: "high" | "medium" | "low";
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

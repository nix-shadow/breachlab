import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "instructor", "learner"] })
    .notNull()
    .default("learner"),
  department: text("department").notNull().default("General"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const trainingPrograms = sqliteTable("training_programs", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull().default("general"),
  difficulty: text("difficulty", {
    enum: ["beginner", "intermediate", "advanced"],
  })
    .notNull()
    .default("beginner"),
  difficultyTier: text("difficulty_tier", {
    enum: ["newbie", "basic", "intermediate", "advanced", "insane"],
  })
    .notNull()
    .default("basic"),
  educationLevel: text("education_level", {
    enum: ["grades-1-5", "grades-6-10", "grades-11-12", "bachelors", "masters"],
  })
    .notNull()
    .default("grades-6-10"),
  estimatedMinutes: integer("estimated_minutes").notNull().default(15),
  isPublished: integer("is_published", { mode: "boolean" })
    .notNull()
    .default(true),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const trainingModules = sqliteTable("training_modules", {
  id: text("id").primaryKey(),
  programId: text("program_id")
    .notNull()
    .references(() => trainingPrograms.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull().default(0),
  title: text("title").notNull(),
  type: text("type", { enum: ["lesson", "quiz", "branching"] })
    .notNull()
    .default("lesson"),
  contentMarkdown: text("content_markdown").notNull().default(""),
  quizJson: text("quiz_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const scenarios = sqliteTable("scenarios", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  channel: text("channel", { enum: ["email", "chat", "url"] })
    .notNull()
    .default("email"),
  difficulty: text("difficulty", { enum: ["easy", "medium", "hard"] })
    .notNull()
    .default("medium"),
  difficultyTier: text("difficulty_tier", {
    enum: ["newbie", "basic", "intermediate", "advanced", "insane"],
  })
    .notNull()
    .default("intermediate"),
  educationLevel: text("education_level", {
    enum: ["grades-1-5", "grades-6-10", "grades-11-12", "bachelors", "masters"],
  })
    .notNull()
    .default("grades-11-12"),
  category: text("category").notNull().default("phishing"),
  isPhish: integer("is_phish", { mode: "boolean" }).notNull().default(true),
  payloadJson: text("payload_json").notNull(),
  redFlagsJson: text("red_flags_json").notNull().default("[]"),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const simulationEvents = sqliteTable("simulation_events", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  guestSessionId: text("guest_session_id"),
  scenarioId: text("scenario_id")
    .notNull()
    .references(() => scenarios.id, { onDelete: "cascade" }),
  action: text("action", {
    enum: [
      "viewed",
      "reported_phish",
      "marked_safe",
      "clicked_link",
      "submitted_credentials",
    ],
  }).notNull(),
  isCorrect: integer("is_correct", { mode: "boolean" }),
  responseTimeMs: integer("response_time_ms"),
  metadataJson: text("metadata_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const trainingProgress = sqliteTable("training_progress", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  guestSessionId: text("guest_session_id"),
  programId: text("program_id")
    .notNull()
    .references(() => trainingPrograms.id, { onDelete: "cascade" }),
  moduleId: text("module_id")
    .notNull()
    .references(() => trainingModules.id, { onDelete: "cascade" }),
  completed: integer("completed", { mode: "boolean" })
    .notNull()
    .default(false),
  score: integer("score"),
  completedAt: integer("completed_at", { mode: "timestamp" }).notNull(),
});

export const safetySettings = sqliteTable("safety_settings", {
  id: text("id").primaryKey(),
  metadataOnlyCredentials: integer("metadata_only_credentials", {
    mode: "boolean",
  })
    .notNull()
    .default(true),
  allowCustomSmtp: integer("allow_custom_smtp", { mode: "boolean" })
    .notNull()
    .default(false),
  allowedDomainsJson: text("allowed_domains_json").notNull().default("[]"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const campaigns = sqliteTable("campaigns", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  channel: text("channel", { enum: ["email", "webhook", "qr", "usb"] })
    .notNull()
    .default("email"),
  scenarioId: text("scenario_id").references(() => scenarios.id, {
    onDelete: "set null",
  }),
  mode: text("mode", { enum: ["sandbox", "smtp", "webhook"] })
    .notNull()
    .default("sandbox"),
  status: text("status", { enum: ["draft", "active", "completed"] })
    .notNull()
    .default("active"),
  targetCount: integer("target_count").notNull().default(0),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const trackingTokens = sqliteTable("tracking_tokens", {
  token: text("token").primaryKey(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  targetLabel: text("target_label").notNull(),
  openedAt: integer("opened_at", { mode: "timestamp" }),
  submittedAt: integer("submitted_at", { mode: "timestamp" }),
  metadataJson: text("metadata_json"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

import { sql } from "drizzle-orm";
import {
  boolean, date, index, integer, pgSequence, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid, varchar,
} from "drizzle-orm/pg-core";

/** Source of the human-readable lead number UP-2026-00001. */
export const leadNumberSeq = pgSequence("lead_number_seq", { startWith: 1 });

const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updated = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const cities = pgTable("cities", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 80 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  country: varchar("country", { length: 2 }).notNull().default("PL"),
  active: boolean("active").notNull().default(true),
  /** Per-city settings (§16): manager, phone, hours. */
  managerId: uuid("manager_id"),
  phone: varchar("phone", { length: 40 }),
  hours: varchar("hours", { length: 120 }),
  createdAt: created(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: text("password_hash"), // scrypt; never plain text
  externalAuthId: varchar("external_auth_id", { length: 160 }),
  role: varchar("role", { length: 20 }).notNull().default("manager"), // admin | manager
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadNumber: varchar("lead_number", { length: 20 }).notNull().unique(),
    firstName: varchar("first_name", { length: 80 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    email: varchar("email", { length: 160 }),
    language: varchar("language", { length: 2 }).notNull(),
    cityId: uuid("city_id").references(() => cities.id),
    cityName: varchar("city_name", { length: 60 }),
    leadType: varchar("lead_type", { length: 20 }).notNull(), // recruit | rental | partner
    vehicleStatus: varchar("vehicle_status", { length: 20 }), // own | rent | working
    platform: varchar("platform", { length: 20 }),
    // rental
    vehicleModel: varchar("vehicle_model", { length: 120 }),
    rentalStart: date("rental_start"),
    rentalPeriod: varchar("rental_period", { length: 20 }),
    // partner
    partnerId: uuid("partner_id"),
    source: varchar("source", { length: 20 }).notNull().default("site"), // site | ai | ads | manual
    status: varchar("status", { length: 20 }).notNull().default("NEW"),
    managerId: uuid("manager_id").references(() => users.id),
    comment: text("comment"),
    consentVersion: varchar("consent_version", { length: 20 }).notNull(),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    // attribution (§15)
    utmSource: varchar("utm_source", { length: 120 }),
    utmMedium: varchar("utm_medium", { length: 120 }),
    utmCampaign: varchar("utm_campaign", { length: 160 }),
    landingPage: varchar("landing_page", { length: 300 }),
    referrer: varchar("referrer", { length: 300 }),
    pagePath: varchar("page_path", { length: 300 }),
    ipHash: varchar("ip_hash", { length: 64 }),
    anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    index("leads_status_idx").on(t.status),
    index("leads_type_idx").on(t.leadType),
    index("leads_created_idx").on(t.createdAt),
    index("leads_phone_idx").on(t.phone),
  ],
);

export const leadStatusHistory = pgTable("lead_status_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  fromStatus: varchar("from_status", { length: 20 }),
  toStatus: varchar("to_status", { length: 20 }).notNull(),
  note: text("note"),
  userId: uuid("user_id").references(() => users.id),
  createdAt: created(),
});

export const vehicles = pgTable("vehicles", {
  id: uuid("id").primaryKey().defaultRandom(),
  brand: varchar("brand", { length: 60 }).notNull(),
  model: varchar("model", { length: 80 }).notNull(),
  year: integer("year").notNull(),
  engine: varchar("engine", { length: 20 }).notNull(),
  transmission: varchar("transmission", { length: 20 }).notNull(),
  bodyType: varchar("body_type", { length: 20 }).notNull(),
  rentalPrice: integer("rental_price"), // PLN, null = on request
  rentalPeriod: varchar("rental_period", { length: 40 }),
  deposit: integer("deposit"),
  extraFees: text("extra_fees"),
  terms: text("terms"),
  cityId: uuid("city_id").references(() => cities.id),
  availabilityStatus: varchar("availability_status", { length: 20 }).notNull().default("available"),
  description: text("description"),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
  updatedAt: updated(),
});

export const vehicleImages = pgTable("vehicle_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
  imageUrl: text("image_url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  altText: varchar("alt_text", { length: 200 }),
});

export const partners = pgTable("partners", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyName: varchar("company_name", { length: 160 }).notNull(),
  contactName: varchar("contact_name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  email: varchar("email", { length: 160 }),
  cityId: uuid("city_id").references(() => cities.id),
  fleetSize: varchar("fleet_size", { length: 20 }),
  cooperationType: varchar("cooperation_type", { length: 20 }),
  status: varchar("status", { length: 20 }).notNull().default("NEW"),
  createdAt: created(),
});

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
  sessionId: varchar("session_id", { length: 64 }).notNull(),
  language: varchar("language", { length: 2 }).notNull(),
  channel: varchar("channel", { length: 20 }).notNull().default("web"),
  needsManager: boolean("needs_manager").notNull().default(false),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
}, (t) => [uniqueIndex("conversations_session_idx").on(t.sessionId)]);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderType: varchar("sender_type", { length: 12 }).notNull(), // user | assistant | manager | system
  messageText: text("message_text").notNull(),
  unanswered: boolean("unanswered").notNull().default(false),
  createdAt: created(),
}, (t) => [index("messages_conv_idx").on(t.conversationId)]);

export const knowledgeBase = pgTable("knowledge_base", {
  id: uuid("id").primaryKey().defaultRandom(),
  category: varchar("category", { length: 40 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  language: varchar("language", { length: 2 }).notNull(),
  active: boolean("active").notNull().default(true),
  version: integer("version").notNull().default(1),
  updatedAt: updated(),
});

export const syncLogs = pgTable("sync_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  entityType: varchar("entity_type", { length: 20 }).notNull(), // lead | partner | event
  entityId: uuid("entity_id").notNull(),
  destination: varchar("destination", { length: 20 }).notNull(), // sheets | telegram
  status: varchar("status", { length: 12 }).notNull().default("pending"), // pending | success | failed | skipped
  errorMessage: text("error_message"),
  attempts: integer("attempts").notNull().default(0),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
  createdAt: created(),
}, (t) => [
  uniqueIndex("sync_logs_unique_idx").on(t.entityType, t.entityId, t.destination),
  index("sync_logs_status_idx").on(t.status),
]);

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  action: varchar("action", { length: 60 }).notNull(),
  entityType: varchar("entity_type", { length: 30 }),
  entityId: uuid("entity_id"),
  details: text("details"),
  createdAt: created(),
});

export const rateLimits = pgTable("rate_limits", {
  key: varchar("key", { length: 120 }).notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.key, t.windowStart] })]);

export const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "MEETING", "DOCUMENTS", "CONNECTED", "LOST"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const _sql = sql; // re-export for migrations helpers

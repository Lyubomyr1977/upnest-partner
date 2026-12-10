import { z } from "zod";

export const LEAD_TYPES = ["recruit", "rental", "partner"] as const;
export const VEHICLE_STATUSES = ["own", "rent", "working"] as const;
export const PLATFORMS = ["Uber", "Bolt", "FREENOW", "any"] as const;
export const PERIODS = ["week", "two_weeks", "month", "longer"] as const;
export const COOPERATIONS = ["fleet", "car_owner", "recruitment", "new_city", "other"] as const;
export const LANGS = ["pl", "uk", "ru", "en"] as const;
export const CONSENT_VERSION = "2026-12-09";

const str = (max: number) => z.string().trim().max(max);
const opt = (max: number) => str(max).optional().default("");
const phone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => /^[+\d][\d\s()-]{7,}$/.test(v) && v.replace(/\D/g, "").length >= 9, "phone");

const tracking = {
  utmSource: opt(120),
  utmMedium: opt(120),
  utmCampaign: opt(160),
  landingPage: opt(300),
  referrer: opt(300),
  pagePath: opt(300),
  website: opt(200), // honeypot, must stay empty
  chatSession: opt(64), // set when the form was opened from the AI assistant
};

const base = {
  name: str(80).min(2, "name"),
  phone,
  city: str(60).min(1).default("Warszawa"),
  comment: opt(2000),
  locale: z.enum(LANGS).default("pl"),
  consent: z.union([z.literal("yes"), z.literal(true)]).transform(() => true as const),
  ...tracking,
};

export const recruitSchema = z.object({
  type: z.literal("recruit"),
  ...base,
  language: z.enum(LANGS).default("pl"),
  vehicleStatus: z.enum(VEHICLE_STATUSES).default("rent"),
  platform: z.enum(PLATFORMS).default("any"),
});

export const rentalSchema = z.object({
  type: z.literal("rental"),
  ...base,
  model: opt(120),
  startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).default(""),
  period: z.enum(PERIODS).default("week"),
});

export const partnerSchema = z.object({
  type: z.literal("partner"),
  ...base,
  company: str(160).min(2, "company"),
  email: z.string().trim().max(160).email("email").optional().or(z.literal("")).default(""),
  fleetSize: opt(20),
  cooperation: z.enum(COOPERATIONS).default("other"),
});

export const leadSchema = z.discriminatedUnion("type", [recruitSchema, rentalSchema, partnerSchema]);
export type LeadInput = z.infer<typeof leadSchema>;

/** Field errors keyed by field name, for the form. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = k;
  }
  return out;
}

import { z } from "zod";

const colour = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, "Use a six-digit hex colour, e.g. #2727DC");
const link = z.union([
  z.literal(""),
  z
    .url()
    .max(2000)
    .refine((value) => /^https?:\/\//.test(value), "Use an HTTP or HTTPS URL"),
]);
const copy = z.string().trim().min(1).max(2000);

export const siteSettingsSchema = z.object({
  eventCategories: z
    .array(z.string().trim().min(1).max(80))
    .min(1)
    .max(40)
    .default(["Social", "Competition", "Cultural"]),
  sponsorAreas: z
    .array(z.string().trim().min(1).max(80))
    .min(1)
    .max(40)
    .default(["Central", "East Auckland", "North Shore", "West Auckland"]),
  committeeGroups: z
    .array(
      z.object({
        key: z
          .string()
          .regex(/^[a-zA-Z0-9_-]+$/)
          .max(80),
        label: z.string().trim().min(1).max(80),
      }),
    )
    .min(1)
    .max(40)
    .default([
      { key: "presidents", label: "Presidents" },
      { key: "executives", label: "Executives" },
      { key: "marketing", label: "Marketing" },
      { key: "publicRelations", label: "Public relations" },
      { key: "social", label: "Social" },
      { key: "cultural", label: "Cultural" },
      { key: "sports", label: "Sports" },
      { key: "other", label: "Other" },
    ]),
  memberFacts: z
    .array(
      z.object({
        key: z
          .string()
          .regex(/^[a-zA-Z0-9_-]+$/)
          .max(80),
        label: z.string().trim().min(1).max(80),
      }),
    )
    .max(20)
    .default([
      { key: "degree", label: "Degree" },
      { key: "ethnicity", label: "Ethnicity" },
      { key: "mbti", label: "MBTI" },
      { key: "favArtist", label: "Favourite artist" },
    ]),

  clubYear: z.number().int().min(2000).max(2100).default(2026),
  primaryColour: colour.default("#2727DC"),
  secondaryColour: colour.default("#FF5252"),
  backgroundColour: colour.default("#F9F9FB"),
  logo: link.default(""),
  footerLogo: link.default(""),
  heroImage: link.default(""),
  heroImageAlt: copy.default("UMSA members posing on a staircase"),
  mascotSit: link.default(""),
  mascotCap: link.default(""),
  aboutMascot: link.default(""),
  membershipUrl: z
    .url()
    .max(2000)
    .refine((value) => value.startsWith("https://"), "Use an HTTPS URL")
    .default(
      "https://docs.google.com/forms/d/e/1FAIpQLSfbAK-wCfqe7MHDuEQs2RHfgQKnNH2eROErsA2FQwixi-isPg/viewform",
    ),
  contactEmail: z.email().default("umsa@projects.wdcc.co.nz"),
  instagram: link.default("https://www.instagram.com/umsanz/"),
  facebook: link.default("https://www.facebook.com/umsanz/"),
  tiktok: link.default(""),
  heroFootnote: copy.default(
    "Non-profit Malaysian student-run club affiliated with the University of Auckland, New Zealand.",
  ),
  cultureHeading: copy.default("Culture"),
  cultureBody: copy.default(
    "Connecting Malaysians across campus, our club celebrates Malaysian culture, fosters friendships, and creates a welcoming space for all students.",
  ),
  communityHeading: copy.default("Community"),
  communityBody: copy.default(
    "From cultural events to social gatherings, we bring a piece of home to your university life. Sign up below to join our club today!",
  ),
  aboutTagline: copy.default("A home away from home."),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export const SITE_DEFAULTS = siteSettingsSchema.parse({});

import mongoose, { Schema } from "mongoose";
import type { SiteSettings } from "../schemas/siteSettings.js";

const fields = Object.fromEntries(
  [
    "primaryColour",
    "secondaryColour",
    "backgroundColour",
    "logo",
    "footerLogo",
    "heroImage",
    "heroImageAlt",
    "mascotSit",
    "mascotCap",
    "aboutMascot",
    "membershipUrl",
    "contactEmail",
    "instagram",
    "facebook",
    "tiktok",
    "heroFootnote",
    "cultureHeading",
    "cultureBody",
    "communityHeading",
    "communityBody",
    "aboutTagline",
  ].map((key) => [key, { type: String }]),
);

const schema = new Schema<SiteSettings & { key: string }>(
  {
    ...fields,
    key: { type: String, unique: true, required: true },
  },
  { timestamps: true },
);

export default mongoose.model("SiteSettings", schema);

import { z } from "zod";

const text = z.string().trim().max(2000).default("");
const required = z.string().trim().min(1).max(200);
const url = z
  .union([
    z.literal(""),
    z
      .url()
      .refine(
        (value) => /^https?:\/\//.test(value),
        "Use an HTTP or HTTPS URL",
      ),
  ])
  .default("");
const date = z.iso.datetime();

export const collectionSchemas = {
  members: z.object({
    fullName: required,
    role: required,
    img: url,
    instagram: url,
    committee: z.string().trim().min(1).max(80).default("other"),
    facts: z
      .record(
        z
          .string()
          .regex(/^[a-zA-Z0-9_-]+$/)
          .max(80),
        z.string().trim().max(2000),
      )
      .default({}),
    degree: text,
    ethnicity: text,
    mbti: text,
    favArtist: text,
    bio: text,
  }),
  events: z
    .object({
      eventName: required,
      eventImage: url,
      eventLink: url,
      eventDescription: text,
      eventDate: date,
      eventEndDate: z.union([z.literal(""), date]).default(""),
      eventTag: z.string().trim().min(1).max(80),
      albumTitle: text,
      albumCover: url,
      albumDescription: text,
      albumLink: url,
      location: text,
      album: text,
    })
    .refine(
      (value) =>
        !value.eventEndDate ||
        Date.parse(value.eventEndDate) > Date.parse(value.eventDate),
      {
        message: "End time must be after the start time",
        path: ["eventEndDate"],
      },
    ),
  sponsors: z.object({
    name: required,
    offer: required,
    detail: text,
    url,
    instagram: url,
    logo: url,
    region: required,
  }),
  gallery: z.object({
    src: url.refine((value) => value.length > 0, "Photo is required"),
    caption: z.string().trim().max(200).default(""),
    album: text,
    albumId: z.string().trim().max(500).default(""),
  }),
  albums: z.object({
    title: required,
    coverImage: url,
    description: text,
    externalLink: url,
  }),
  faqs: z.object({
    question: required,
    answer: z.string().trim().min(1).max(5000),
  }),
};

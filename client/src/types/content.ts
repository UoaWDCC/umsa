export const UMSA_LINKTREE = "https://linktr.ee/Umsanz";
export const EVENT_TAGS = ["Social", "Competition", "Cultural"] as const;
export type EventTag = string;

export const COMMITTEE_ORDER = [
  "presidents",
  "executives",
  "marketing",
  "publicRelations",
  "social",
  "cultural",
  "sports",
  "other",
] as const;
export type CommitteeName = string;
export const COMMITTEE_LABELS: Record<CommitteeName, string> = {
  presidents: "Presidents",
  executives: "Executives",
  marketing: "Marketing",
  publicRelations: "Public Relations",
  social: "Social",
  cultural: "Cultural",
  sports: "Sports",
  other: "Other",
};

export type Member = {
  committee?: CommitteeName;
  id: string;
  fullName: string;
  role: string;

  img?: string;
  instagram: string;
  facts?: Record<string, string>;
  degree: string;
  ethnicity: string;
  mbti: string;
  favArtist: string;
  bio: string;
};

export type EventRecord = {
  id: string;
  eventName: string;
  eventImage: string;
  eventLink: string;
  eventDescription: string;
  eventDate: string;
  eventEndDate?: string;
  eventTag: EventTag;
  location: string;

  album?: string;
};

export const REGIONS = [
  "Central",
  "East Auckland",
  "North Shore",
  "West Auckland",
] as const;
export type Region = string;

export type Sponsor = {
  id: string;
  name: string;

  offer: string;

  detail?: string;

  url?: string;
  instagram?: string;

  logo?: string;

  region: Region;
};

export type GalleryItem = {
  id: string;
  src: string;
  caption: string;
  album: string;
  albumId?: string;
};

export type FaqItem = { id: string; question: string; answer: string };

export type Album = {
  id: string;
  title: string;
  coverImage: string;
  description: string;
  externalLink: string;
  eventId?: string;
  photoCount: number;
  createdAt?: string;
  eventDate?: string;
};

import mongoose, { Document, Schema } from "mongoose";

export interface IHomeContentDocument extends Document {
  sections?: { id: string; heading: string; description: string }[];
  heroImage?: string;
  heroImageAlt?: string;
  heading: string;
  subtitle: string;
  introVideoUrl?: string;
  aboutHeading: string;
  aboutBody: string;
}

const HomeContentSchema = new Schema<IHomeContentDocument>(
  {
    sections: {
      type: [{ id: String, heading: String, description: String, _id: false }],
      default: [],
    },
    heroImage: { type: String, default: "" },
    heroImageAlt: { type: String, default: "" },
    heading: { type: String, required: true },
    subtitle: { type: String, required: true },
    introVideoUrl: { type: String, default: "" },
    aboutHeading: { type: String, default: "WHAT IS UMSA?" },
    aboutBody: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model<IHomeContentDocument>(
  "HomeContent",
  HomeContentSchema,
);

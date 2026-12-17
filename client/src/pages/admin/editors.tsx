import { eventHasEnded } from "../../lib/eventDates";
import OptionsEditor from "../../components/admin/OptionsEditor";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { useCollection } from "../../hooks/useCollection";
import { SITE_DEFAULTS } from "../../schemas/siteSettings";
import CollectionEditor, { type Field } from "./CollectionEditor";
import {
  EVENT_TAGS,
  REGIONS,
  COMMITTEE_ORDER,
  COMMITTEE_LABELS,
} from "../../types/content";

const memberFields: Field[] = [
  {
    name: "committee",
    label: "Committee",
    type: "select",
    options: COMMITTEE_ORDER,
    optionLabels: COMMITTEE_LABELS,
  },
  { name: "fullName", label: "Name", required: true },
  { name: "role", label: "Role", required: true },
  { name: "img", label: "Photo", type: "image" },
  { name: "degree", label: "Degree" },
  { name: "ethnicity", label: "Ethnicity" },
  { name: "mbti", label: "MBTI" },
  { name: "favArtist", label: "Favourite artist" },
  { name: "bio", label: "Bio", type: "textarea" },
  { name: "instagram", label: "Instagram URL" },
];

const eventFields: Field[] = [
  { name: "eventName", label: "Event name", required: true },
  {
    name: "eventDate",
    label: "Starts",
    type: "date-time",
    required: true,
  },
  {
    name: "eventTag",
    label: "Category",
    type: "select",
    options: EVENT_TAGS,
    required: true,
  },
  { name: "eventEndDate", label: "Ends (optional)", type: "date-time" },
  { name: "location", label: "Location" },
  { name: "eventDescription", label: "Description", type: "textarea" },
  { name: "eventImage", label: "Image", type: "image" },
  { name: "eventLink", label: "Signup link (Google Form)", type: "url" },
];

const sponsorFields: Field[] = [
  { name: "name", label: "Name", required: true },
  { name: "offer", label: "Offer (goes on the ticket)", required: true },
  { name: "logo", label: "Logo", type: "image" },
  { name: "region", label: "Area", type: "select", options: REGIONS },
  {
    name: "detail",
    label: "Conditions (shown when the ticket opens)",
    type: "textarea",
  },
  { name: "url", label: "Website" },
  { name: "instagram", label: "Instagram URL" },
];

const faqFields: Field[] = [
  { name: "question", label: "Question", required: true },
  { name: "answer", label: "Answer", type: "textarea", required: true },
];

export const TeamEditor = () => {
  const settings = useSiteSettings();
  const members = useCollection<{ id: string; committee: string }>("members");
  const config = settings.data ?? SITE_DEFAULTS;
  const groups = [
    ...new Set([
      ...config.committeeGroups.map((g) => g.key),
      ...(members.data ?? []).map((m) => m.committee || "other"),
    ]),
  ];
  const fields: Field[] = memberFields
    .filter(
      (f) => !["degree", "ethnicity", "mbti", "favArtist"].includes(f.name),
    )
    .map((f) =>
      f.name === "committee"
        ? {
            ...f,
            options: groups,
            optionLabels: Object.fromEntries(
              config.committeeGroups.map((g) => [g.key, g.label]),
            ),
          }
        : f,
    );
  fields.splice(
    4,
    0,
    ...config.memberFacts.map((f) => ({
      name: ["degree", "ethnicity", "mbti", "favArtist"].includes(f.key)
        ? f.key
        : `facts.${f.key}`,
      label: f.label,
    })),
  );
  return (
    <CollectionEditor
      collection="members"
      title="Team members"
      fields={fields}
      primary="fullName"
      secondary="role"
      thumb="img"
      actions={
        <>
          <OptionsEditor name="committeeGroups" title="Committee groups" />
          <OptionsEditor name="memberFacts" title="Profile fields" />
        </>
      }
    />
  );
};
export const EventsEditor = () => {
  const settings = useSiteSettings();
  const events = useCollection<{ id: string; eventTag: string }>("events");
  const categories = [
    ...new Set([
      ...(settings.data ?? SITE_DEFAULTS).eventCategories,
      ...(events.data ?? []).map((e) => e.eventTag),
    ]),
  ];
  return (
    <CollectionEditor
      collection="events"
      title="Events"
      fields={eventFields.map((f) =>
        f.name === "eventTag" ? { ...f, options: categories } : f,
      )}
      primary="eventName"
      secondary="eventDate"
      thumb="eventImage"
      actions={<OptionsEditor name="eventCategories" title="Categories" />}
      filters={[
        {
          label: "Upcoming",
          test: (r) =>
            !eventHasEnded({
              eventDate: String(r.eventDate),
              eventEndDate: String(r.eventEndDate || ""),
            }),
        },
        {
          label: "Past",
          test: (r) =>
            eventHasEnded({
              eventDate: String(r.eventDate),
              eventEndDate: String(r.eventEndDate || ""),
            }),
        },
        { label: "All", test: () => true },
      ]}
    />
  );
};
export const SponsorsEditor = () => {
  const settings = useSiteSettings();
  const sponsors = useCollection<{ id: string; region: string }>("sponsors");
  const areas = [
    ...new Set([
      ...(settings.data ?? SITE_DEFAULTS).sponsorAreas,
      ...(sponsors.data ?? []).map((s) => s.region),
    ]),
  ];
  return (
    <CollectionEditor
      collection="sponsors"
      title="Sponsors"
      fields={sponsorFields.map((f) =>
        f.name === "region" ? { ...f, options: areas } : f,
      )}
      primary="name"
      secondary="region"
      thumb="logo"
      actions={<OptionsEditor name="sponsorAreas" title="Areas" />}
    />
  );
};

export const FaqEditor = () => (
  <CollectionEditor
    collection="faqs"
    title="FAQs"
    fields={faqFields}
    primary="question"
    secondary="answer"
  />
);

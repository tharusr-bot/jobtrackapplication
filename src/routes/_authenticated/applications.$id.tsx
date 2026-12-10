import { createFileRoute } from "@tanstack/react-router";
import { Detail } from "@/components/jobs/pages/applications.$id";

export const Route = createFileRoute("/_authenticated/applications/$id")({
  head: () => ({
    meta: [
      { title: "Application details – JobTrack" },
      { name: "description", content: "Details, interview notes and follow-up for a job application." },
      { property: "og:title", content: "Application details – JobTrack" },
      { property: "og:description", content: "Details, interview notes and follow-up for a job application." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Detail,
});

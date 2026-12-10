import { createFileRoute } from "@tanstack/react-router";
import { Events } from "@/components/jobs/pages/events";

export const Route = createFileRoute("/demo/events")({
  head: () => ({
    meta: [
      { title: "Upcoming Events – JobTrack Demo" },
      { name: "description", content: "Upcoming interviews, application deadlines and follow-up reminders." },
      { property: "og:title", content: "Upcoming Events – JobTrack Demo" },
      { property: "og:description", content: "Upcoming interviews, application deadlines and follow-up reminders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Events,
});

import { createFileRoute } from "@tanstack/react-router";
import { CalendarPage } from "@/components/jobs/pages/calendar";

export const Route = createFileRoute("/demo/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar – JobTrack Demo" },
      { name: "description", content: "Monthly calendar of application deadlines, interviews and follow-ups." },
      { property: "og:title", content: "Calendar – JobTrack Demo" },
      { property: "og:description", content: "Monthly calendar of application deadlines, interviews and follow-ups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalendarPage,
});

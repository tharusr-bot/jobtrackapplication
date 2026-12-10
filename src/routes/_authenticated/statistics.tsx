import { createFileRoute } from "@tanstack/react-router";
import { Stats } from "@/components/jobs/pages/statistics";

export const Route = createFileRoute("/_authenticated/statistics")({
  head: () => ({
    meta: [
      { title: "Statistics – JobTrack" },
      { name: "description", content: "Monthly job application statistics and status distribution." },
      { property: "og:title", content: "Statistics – JobTrack" },
      { property: "og:description", content: "Monthly job application statistics and status distribution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Stats,
});

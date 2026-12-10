import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/jobs/pages/dashboard";

export const Route = createFileRoute("/demo/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard – JobTrack Demo" },
      { name: "description", content: "Overview of your job applications, upcoming interviews, deadlines and follow-ups." },
      { property: "og:title", content: "Dashboard – JobTrack Demo" },
      { property: "og:description", content: "Overview of your job applications, upcoming interviews, deadlines and follow-ups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

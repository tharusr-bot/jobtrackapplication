import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/jobs/pages/dashboard";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard – JobTrack" },
      { name: "description", content: "Overview of your job applications, upcoming interviews, deadlines and follow-ups." },
      { property: "og:title", content: "Dashboard – JobTrack" },
      { property: "og:description", content: "Overview of your job applications, upcoming interviews, deadlines and follow-ups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

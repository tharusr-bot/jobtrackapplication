import { createFileRoute } from "@tanstack/react-router";
import { ApplicationsPage } from "@/components/jobs/pages/applications.index";

export const Route = createFileRoute("/_authenticated/applications/")({
  head: () => ({
    meta: [
      { title: "My Applications – JobTrack" },
      { name: "description", content: "Search, filter and manage all your job applications." },
      { property: "og:title", content: "My Applications – JobTrack" },
      { property: "og:description", content: "Search, filter and manage all your job applications." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ApplicationsPage,
});

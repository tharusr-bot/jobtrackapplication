import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/jobs/AppShell";
import { ApplicationsTable } from "@/components/jobs/ApplicationsTable";
import { useApplications } from "@/lib/jobs";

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
  component: () => {
    const apps = useApplications();
    return (
      <>
        <PageHeader title="My Applications" subtitle={`${apps.length} saved application${apps.length === 1 ? "" : "s"}. Click a row to see details.`} />
        <ApplicationsTable apps={apps} />
      </>
    );
  },
});

import { PageHeader } from "@/components/jobs/AppShell";
import { ApplicationsTable } from "@/components/jobs/ApplicationsTable";
import { useApplications } from "@/lib/jobs";

export function ApplicationsPage() {
    const apps = useApplications();
    return (<>
      <PageHeader title="My Applications" subtitle={`${apps.length} saved application${apps.length === 1 ? "" : "s"}. Click a row to see details.`} />
      <ApplicationsTable apps={apps} />
    </>);
}


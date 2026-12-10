import { PageHeader } from "@/components/jobs/AppShell";
import { Panel } from "@/components/jobs/Panel";
import { EventsList } from "@/components/jobs/EventsList";
import { getEvents, useApplications } from "@/lib/jobs";

export function Events() {
  const events = getEvents(useApplications());
  const overdue = events.filter((e) => e.overdue && e.type === "followup");
  const upcoming = events.filter((e) => !e.overdue);
  return (
    <>
      <PageHeader title="Upcoming Events" subtitle="Interviews, deadlines for jobs you're interested in, and follow-ups." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title={`Overdue follow-ups (${overdue.length})`} className={overdue.length ? "border-destructive/40" : ""}>
          <EventsList events={overdue} empty="No overdue follow-ups. Nice!" />
        </Panel>
        <Panel title="Interviews"><EventsList events={upcoming.filter((e) => e.type === "interview")} empty="No upcoming interviews." /></Panel>
        <Panel title="Deadlines & follow-ups"><EventsList events={upcoming.filter((e) => e.type !== "interview")} empty="No upcoming deadlines or follow-ups." /></Panel>
      </div>
    </>
  );
}

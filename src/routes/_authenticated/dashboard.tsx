import { createFileRoute, Link } from "@tanstack/react-router";
import { Briefcase, MessagesSquare, Trophy, Hourglass, ScanSearch, CircleX, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/jobs/AppShell";
import { Panel, StatCard } from "@/components/jobs/Panel";
import { ApplicationsTable } from "@/components/jobs/ApplicationsTable";
import { EventsList } from "@/components/jobs/EventsList";
import { MonthlyChart, StatusBars } from "@/components/jobs/StatsCharts";
import { AutomationActivity } from "@/components/jobs/AutomationActivity";
import { getEvents, getSummary, useApplications, useAutomation } from "@/lib/jobs";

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

function Dashboard() {
  const apps = useApplications();
  const { activities } = useAutomation();
  const s = getSummary(apps);
  const events = getEvents(apps).filter((e) => e.overdue ? e.type === "followup" : e.daysAway <= 30);
  const recentlyDetected = apps.filter(app => app.source === 'gmail').sort((a, b) => (b.detectedAt ?? '').localeCompare(a.detectedAt ?? '')).slice(0, 5);
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your job search in Finland at a glance.">
        <Button variant="outline" asChild><Link to="/automation"><Mail /> Email Automation</Link></Button>
      </PageHeader>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Applications" value={s.total} icon={<Briefcase className="size-4" />} tone="bg-primary/10 text-primary" />
        <StatCard label="Interviews" value={s.interviews} icon={<MessagesSquare className="size-4" />} tone="bg-status-interview/15 text-status-interview" />
        <StatCard label="Offers Received" value={s.offers} icon={<Trophy className="size-4" />} tone="bg-status-offer/15 text-status-offer" />
        <StatCard label="Pending Applications" value={s.pending} icon={<Hourglass className="size-4" />} tone="bg-status-applied/12 text-status-applied" />
        <StatCard label="Under Review" value={s.underReview} icon={<ScanSearch className="size-4" />} tone="bg-status-applied/12 text-status-applied" />
        <StatCard label="Rejections" value={s.rejected} icon={<CircleX className="size-4" />} tone="bg-status-rejected/12 text-status-rejected" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          <h2 className="text-base font-bold">My Applications</h2>
          <ApplicationsTable apps={apps} limit={8} />
        </div>
        <Panel title="Upcoming Events" action={<Button variant="link" size="sm" asChild><Link to="/events">See all</Link></Button>}>
          <EventsList events={events.slice(0, 6)} empty="No interviews, deadlines or follow-ups in the next 30 days." />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Recently Detected" action={<Button variant="link" size="sm" asChild><Link to="/automation">Sync Gmail</Link></Button>}>
          {recentlyDetected.length ? <ApplicationsTable apps={recentlyDetected} limit={5} /> : <p className="py-10 text-center text-sm text-muted-foreground">No Gmail-detected applications yet. Manual tracking remains available.</p>}
        </Panel>
        <Panel title="Automation Activity"><AutomationActivity items={activities.slice(0, 8)} /></Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Monthly Statistics" className="lg:col-span-2"><MonthlyChart apps={apps} height={260} /></Panel>
        <Panel title="By status"><StatusBars apps={apps} /></Panel>
      </div>
    </>
  );
}

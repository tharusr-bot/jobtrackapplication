import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/jobs/AppShell";
import { Panel, StatCard } from "@/components/jobs/Panel";
import { MonthlyChart, StatusPie } from "@/components/jobs/StatsCharts";
import { getMonthly, useApplications } from "@/lib/jobs";
import { Send, MessagesSquare, Trophy, XCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

function Stats() {
  const apps = useApplications();
  const monthly = getMonthly(apps);
  const sum = (k: "applications" | "interviews" | "offers" | "rejected") => monthly.reduce((n, r) => n + r[k], 0);
  return (
    <>
      <PageHeader title="Statistics" subtitle="Calculated from your saved applications." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Submitted" value={sum("applications")} icon={<Send className="size-4" />} tone="bg-primary/10 text-primary" />
        <StatCard label="Interviews" value={sum("interviews")} icon={<MessagesSquare className="size-4" />} tone="bg-status-interview/15 text-status-interview" />
        <StatCard label="Offers" value={sum("offers")} icon={<Trophy className="size-4" />} tone="bg-status-offer/15 text-status-offer" />
        <StatCard label="Rejected" value={sum("rejected")} icon={<XCircle className="size-4" />} tone="bg-status-rejected/12 text-status-rejected" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Per month" className="lg:col-span-2"><MonthlyChart apps={apps} height={320} /></Panel>
        <Panel title="Status distribution"><StatusPie apps={apps} height={320} /></Panel>
      </div>
      {monthly.length > 0 && (
        <Panel title="Monthly breakdown" className="mt-6">
          <Table>
            <TableHeader><TableRow><TableHead>Month</TableHead><TableHead className="text-right">Submitted</TableHead><TableHead className="text-right">Interviews</TableHead><TableHead className="text-right">Offers</TableHead><TableHead className="text-right">Rejected</TableHead></TableRow></TableHeader>
            <TableBody>
              {[...monthly].reverse().map((r) => (
                <TableRow key={r.month}><TableCell className="font-semibold">{r.label}</TableCell><TableCell className="text-right">{r.applications}</TableCell><TableCell className="text-right">{r.interviews}</TableCell><TableCell className="text-right">{r.offers}</TableCell><TableCell className="text-right">{r.rejected}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-3 text-xs text-muted-foreground">“Submitted” excludes jobs still marked Interested. Interviews count applications with an interview date or Interview status.</p>
        </Panel>
      )}
    </>
  );
}

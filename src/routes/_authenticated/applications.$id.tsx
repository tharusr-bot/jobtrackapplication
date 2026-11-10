import { useJobStore } from "@/lib/use-job-store";
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, ExternalLink, FileText, Pencil, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Panel } from "@/components/jobs/Panel";
import { StatusBadge } from "@/components/jobs/StatusBadge";
import { DeleteDialog } from "@/components/jobs/DeleteDialog";
import { useApplicationForm } from "@/components/jobs/AppShell";
import { STATUSES, fmtDate, todayISO, useApplications, type Application, type InterviewNotes, type Status } from "@/lib/jobs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/applications/$id")({
  head: () => ({
    meta: [
      { title: "Application details – JobTrack" },
      { name: "description", content: "Details, interview notes and follow-up for a job application." },
      { property: "og:title", content: "Application details – JobTrack" },
      { property: "og:description", content: "Details, interview notes and follow-up for a job application." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  const apps = useApplications();
  const app = apps.find((a) => a.id === id);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  if (!app)
    return (
      <div className="py-20 text-center">
        <p className="font-semibold">{hydrated ? "Application not found" : "Loading…"}</p>
        {hydrated && <Button variant="link" asChild><Link to="/applications">Back to applications</Link></Button>}
      </div>
    );
  return <DetailView app={app} />;
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-sm"><FileText className="size-4 text-muted-foreground" /> {label}</span>
      {url ? (
        <Button variant="outline" size="sm" asChild><a href={url} target="_blank" rel="noreferrer"><ExternalLink /> Open</a></Button>
      ) : <span className="text-sm text-muted-foreground">Not added</span>}
    </div>
  );
}

function DetailView({ app }: { app: Application }) {
  const jobStore = useJobStore();
  const { openForm } = useApplicationForm();
  const navigate = useNavigate();
  const [del, setDel] = useState<Application | null>(null);
  const [notes, setNotes] = useState<InterviewNotes>(app.interview);
  const [interviewDate, setInterviewDate] = useState(app.interviewDate);
  const [followUp, setFollowUp] = useState(app.followUpDate);

  useEffect(() => { setNotes(app.interview); setInterviewDate(app.interviewDate); setFollowUp(app.followUpDate); }, [app]);

  const overdue = app.followUpDate && !app.followUpDone && app.followUpDate < todayISO();
  const dirty = JSON.stringify(notes) !== JSON.stringify(app.interview) || interviewDate !== app.interviewDate;

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="-ml-2 mb-3"><Link to="/applications"><ArrowLeft /> All applications</Link></Button>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2"><StatusBadge status={app.status} /></div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{app.title}</h1>
          <p className="mt-1 text-muted-foreground">{app.company}{app.location ? ` · ${app.location}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={app.status} onValueChange={async (v) => { if (await jobStore.update(app.id, { status: v as Status })) toast.success(`Status set to ${v}`); }}>
            <SelectTrigger className="w-44" aria-label="Update status"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" onClick={() => openForm(app)}><Pencil /> Edit</Button>
          <Button variant="outline" className="text-destructive" onClick={() => setDel(app)}><Trash2 /> Delete</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Details">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Application date", fmtDate(app.applicationDate)],
                ["Application deadline", fmtDate(app.deadline)],
                ["Interview date", fmtDate(app.interviewDate) + (app.interview.time ? ` at ${app.interview.time}` : "")],
                ["Follow-up date", fmtDate(app.followUpDate)],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>
              ))}
            </dl>
            {app.notes && (
              <div className="mt-5 border-t pt-4">
                <p className="mb-1 text-sm text-muted-foreground">Notes</p>
                <p className="whitespace-pre-wrap text-sm">{app.notes}</p>
              </div>
            )}
          </Panel>

          <Panel title="Interview notes">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="iv-date">Interview date</Label>
                <Input id="iv-date" type="date" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="iv-time">Interview time (optional)</Label>
                <Input id="iv-time" type="time" value={notes.time} onChange={(e) => setNotes({ ...notes, time: e.target.value })} /></div>
            </div>
            {([
              ["preparation", "Preparation notes", "What to research, stories to tell…"],
              ["questions", "Questions to ask the employer", "Team size, onboarding, language at work…"],
              ["takeaways", "Important information from the interview", "Salary range, next steps, people met…"],
            ] as const).map(([k, l, ph]) => (
              <div key={k} className="mt-4 space-y-1.5">
                <Label htmlFor={`iv-${k}`}>{l}</Label>
                <Textarea id={`iv-${k}`} rows={3} placeholder={ph} value={notes[k]} onChange={(e) => setNotes({ ...notes, [k]: e.target.value })} />
              </div>
            ))}
            <div className="mt-4 flex justify-end gap-2">
              {dirty && <Button variant="ghost" onClick={() => { setNotes(app.interview); setInterviewDate(app.interviewDate); }}>Discard</Button>}
              <Button disabled={!dirty} onClick={async () => { if (await jobStore.update(app.id, { interview: notes, interviewDate })) toast.success("Interview notes saved"); }}>Save notes</Button>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Follow-up reminder" className={cn(overdue && "border-destructive/40")}>
            {app.followUpDate && (
              <p className={cn("mb-3 text-sm", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
                {app.followUpDone ? "Completed ✓" : overdue ? `Overdue since ${fmtDate(app.followUpDate)}` : `Due ${fmtDate(app.followUpDate)}`}
              </p>
            )}
            <div className="flex gap-2">
              <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} aria-label="Follow-up date" />
              <Button variant="outline" disabled={followUp === app.followUpDate}
                onClick={async () => { if (await jobStore.update(app.id, { followUpDate: followUp, followUpDone: false })) toast.success(followUp ? "Follow-up date set" : "Follow-up removed"); }}>Set</Button>
            </div>
            {app.followUpDate && (
              app.followUpDone ? (
                <Button variant="ghost" size="sm" className="mt-3" onClick={() => jobStore.update(app.id, { followUpDone: false })}><Undo2 /> Mark as not done</Button>
              ) : (
                <Button size="sm" className="mt-3 w-full" onClick={async () => { if (await jobStore.update(app.id, { followUpDone: true })) toast.success("Follow-up marked as done"); }}><Check /> Mark follow-up completed</Button>
              )
            )}
          </Panel>

          <Panel title="Links">
            <div className="divide-y">
              <LinkRow label="Job advertisement" url={app.jobUrl} />
              <LinkRow label="CV" url={app.cvUrl} />
              <LinkRow label="Cover letter" url={app.coverLetterUrl} />
            </div>
          </Panel>
        </div>
      </div>
      <DeleteDialog app={del} onClose={() => setDel(null)} onDeleted={() => navigate({ to: "/applications" })} />
    </>
  );
}

import { useTrackerPath } from "@/lib/demo";
import { useJobStore } from "@/lib/use-job-store";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownUp, ExternalLink, MoreHorizontal, Pencil, Search, Trash2, Eye, Briefcase, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUSES, fmtDate, nextImportantDate, EVENT_LABEL, type Application, type Status } from "@/lib/jobs";
import { StatusBadge } from "./StatusBadge";
import { useApplicationForm } from "./AppShell";
import { DeleteDialog } from "./DeleteDialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function ApplicationsTable({ apps, limit }: { apps: Application[]; limit?: number }) {
  const trackerPath = useTrackerPath();
  const jobStore = useJobStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | Status>("all");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [toDelete, setToDelete] = useState<Application | null>(null);
  const { openForm } = useApplicationForm();
  const navigate = useNavigate();

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const r = apps
      .filter((a) => status === "all" || a.status === status)
      .filter((a) => !term || a.company.toLowerCase().includes(term) || a.title.toLowerCase().includes(term))
      .sort((a, b) => (sort === "desc" ? b.applicationDate.localeCompare(a.applicationDate) : a.applicationDate.localeCompare(b.applicationDate)));
    return limit ? r.slice(0, limit) : r;
  }, [apps, q, status, sort, limit]);

  return (
    <div className="min-w-0 rounded-xl border bg-card">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search company or job title…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
          <SelectTrigger className="sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => setSort((s) => (s === "desc" ? "asc" : "desc"))}>
          <ArrowDownUp /> {sort === "desc" ? "Newest first" : "Oldest first"}
        </Button>
      </div>

      {apps.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-accent text-primary"><Briefcase className="size-5" /></div>
          <p className="font-semibold">No applications yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">Add your first job opportunity to start tracking your search.</p>
          <Button onClick={() => openForm()}><Plus /> Add Application</Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">No applications match your search or filter.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Company</TableHead>
              <TableHead>Job title</TableHead>
              <TableHead className="hidden md:table-cell">Location</TableHead>
              <TableHead className="hidden sm:table-cell">Applied</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Next important date</TableHead>
              <TableHead className="w-12 pr-4 text-right"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => {
              const next = nextImportantDate(a);
              return (
                <TableRow key={a.id} className="cursor-pointer" onClick={() => navigate({ to: trackerPath("/applications/$id"), params: { id: a.id } })}>
                  <TableCell className="pl-4 font-semibold">{a.company}</TableCell>
                  <TableCell>{a.title}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{a.location || "—"}</TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">{fmtDate(a.applicationDate)}</TableCell>
                  <TableCell><StatusBadge status={a.status} /></TableCell>
                  <TableCell className="hidden whitespace-nowrap lg:table-cell">
                    {next ? (
                      <span className={cn("text-sm", next.overdue && "font-semibold text-destructive")}>
                        {fmtDate(next.date)} <span className="text-xs text-muted-foreground">· {EVENT_LABEL[next.type]}{next.overdue ? " (overdue)" : ""}</span>
                      </span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Actions for ${a.company}`}><MoreHorizontal /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={trackerPath("/applications/$id")} params={{ id: a.id }}><Eye /> View details</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => openForm(a)}><Pencil /> Edit</DropdownMenuItem>
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>Change status</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>
                            <DropdownMenuLabel>Set status</DropdownMenuLabel>
                            {STATUSES.map((s) => (
                              <DropdownMenuItem key={s} disabled={s === a.status}
                                onSelect={async () => { if (await jobStore.update(a.id, { status: s })) toast.success(`Status set to ${s}`); }}>
                                {s}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                        {a.jobUrl && (
                          <DropdownMenuItem asChild>
                            <a href={a.jobUrl} target="_blank" rel="noreferrer"><ExternalLink /> Open job ad</a>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setToDelete(a)}>
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {limit && apps.length > limit && (
        <div className="border-t p-3 text-center">
          <Button variant="link" asChild><Link to={trackerPath("/applications")}>View all {apps.length} applications</Link></Button>
        </div>
      )}
      <DeleteDialog app={toDelete} onClose={() => setToDelete(null)} />
    </div>
  );
}

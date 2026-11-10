import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek } from "date-fns";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/jobs/AppShell";
import { EVENT_STYLES } from "@/components/jobs/StatusBadge";
import { EVENT_LABEL, getAllEvents, useApplications, type EventType } from "@/lib/jobs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar – JobTrack" },
      { name: "description", content: "Monthly calendar of application deadlines, interviews and follow-ups." },
      { property: "og:title", content: "Calendar – JobTrack" },
      { property: "og:description", content: "Monthly calendar of application deadlines, interviews and follow-ups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const events = getAllEvents(useApplications());
  const days = eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) });
  const byDay = new Map<string, typeof events>();
  events.forEach((e) => byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]));

  return (
    <>
      <PageHeader title="Calendar" subtitle="Click an event to open its application.">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft /></Button>
          <span className="w-36 text-center font-semibold">{format(month, "MMMM yyyy")}</span>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight /></Button>
          <Button variant="ghost" onClick={() => setMonth(startOfMonth(new Date()))}>Today</Button>
        </div>
      </PageHeader>
      <div className="mb-3 flex flex-wrap gap-4 text-xs">
        {(Object.keys(EVENT_LABEL) as EventType[]).map((t) => (
          <span key={t} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", EVENT_STYLES[t].dot)} />{EVENT_LABEL[t]}</span>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-semibold text-muted-foreground">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const key = format(d, "yyyy-MM-dd");
            const list = byDay.get(key) ?? [];
            return (
              <div key={key} className={cn("min-h-20 border-b border-r p-1 sm:min-h-28 sm:p-1.5", !isSameMonth(d, month) && "bg-muted/40 text-muted-foreground")}>
                <div className={cn("mb-1 grid size-6 place-items-center rounded-full text-xs font-semibold", isToday(d) && "bg-primary text-primary-foreground")}>{format(d, "d")}</div>
                <div className="space-y-1">
                  {list.map((e) => (
                    <Link key={e.app.id + e.type} to="/applications/$id" params={{ id: e.app.id }}
                      title={`${EVENT_LABEL[e.type]}: ${e.app.title} at ${e.app.company}`}
                      className={cn("block truncate rounded border px-1 py-0.5 text-[10px] font-semibold hover:opacity-80 sm:text-[11px]", EVENT_STYLES[e.type].chip,
                        e.type === "followup" && e.app.followUpDone && "line-through opacity-60")}>
                      <span className="hidden sm:inline">{EVENT_LABEL[e.type]} · </span>{e.app.company}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

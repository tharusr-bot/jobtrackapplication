import { useTrackerPath } from "@/lib/demo";
import { useJobStore } from "@/lib/use-job-store";
import { Link } from "@tanstack/react-router";
import { Check, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtDate, type JobEvent } from "@/lib/jobs";
import { EventChip } from "./StatusBadge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function when(e: JobEvent) {
  if (e.daysAway === 0) return "Today";
  if (e.daysAway === 1) return "Tomorrow";
  if (e.daysAway < 0) return `${-e.daysAway} day${e.daysAway === -1 ? "" : "s"} overdue`;
  return `In ${e.daysAway} days`;
}

export function EventsList({ events, empty = "Nothing coming up." }: { events: JobEvent[]; empty?: string }) {
  const trackerPath = useTrackerPath();
  const jobStore = useJobStore();
  if (!events.length)
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <CalendarClock className="size-5" /> {empty}
      </div>
    );
  return (
    <ul className="divide-y">
      {events.map((e) => {
        const urgent = e.overdue || (e.type === "deadline" && e.daysAway <= 3);
        return (
          <li key={e.app.id + e.type} className={cn("flex items-center gap-3 px-1 py-3", e.overdue && "rounded-md bg-destructive/5 px-2")}>
            <div className="flex-1 min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <EventChip type={e.type} />
                <span className={cn("text-xs font-semibold", urgent ? "text-destructive" : "text-muted-foreground")}>{when(e)}</span>
              </div>
              <Link to={trackerPath("/applications/$id")} params={{ id: e.app.id }} className="block truncate text-sm font-semibold hover:underline">
                {e.app.title} · {e.app.company}
              </Link>
              <p className="text-xs text-muted-foreground">
                {fmtDate(e.date)}
                {e.type === "interview" && e.app.interview.time ? ` at ${e.app.interview.time}` : ""}
              </p>
            </div>
            {e.type === "followup" && (
              <Button size="sm" variant="outline" onClick={async () => { if (await jobStore.update(e.app.id, { followUpDone: true })) toast.success("Follow-up marked as done"); }}>
                <Check /> Done
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

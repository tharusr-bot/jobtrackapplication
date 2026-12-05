import { cn } from "@/lib/utils";
import type { Status, EventType } from "@/lib/jobs";
import { EVENT_LABEL } from "@/lib/jobs";

export const STATUS_STYLES: Record<Status, { badge: string; dot: string; fill: string }> = {
  Interested: { badge: "bg-status-interested/12 text-status-interested border-status-interested/25", dot: "bg-status-interested", fill: "var(--status-interested)" },
  Applied: { badge: "bg-status-applied/12 text-status-applied border-status-applied/25", dot: "bg-status-applied", fill: "var(--status-applied)" },
  "Under Review": { badge: "bg-status-applied/12 text-status-applied border-status-applied/25", dot: "bg-status-applied", fill: "var(--status-applied)" },
  Interview: { badge: "bg-status-interview/15 text-status-interview border-status-interview/30", dot: "bg-status-interview", fill: "var(--status-interview)" },
  Assessment: { badge: "bg-status-interview/15 text-status-interview border-status-interview/30", dot: "bg-status-interview", fill: "var(--status-interview)" },
  Offer: { badge: "bg-status-offer/12 text-status-offer border-status-offer/25", dot: "bg-status-offer", fill: "var(--status-offer)" },
  Rejected: { badge: "bg-status-rejected/12 text-status-rejected border-status-rejected/25", dot: "bg-status-rejected", fill: "var(--status-rejected)" },
  Withdrawn: { badge: "bg-status-interested/12 text-status-interested border-status-interested/25", dot: "bg-status-interested", fill: "var(--status-interested)" },
  "Offer Received": { badge: "bg-status-offer/12 text-status-offer border-status-offer/25", dot: "bg-status-offer", fill: "var(--status-offer)" },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold", s.badge, className)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {status}
    </span>
  );
}

export const EVENT_STYLES: Record<EventType, { chip: string; dot: string }> = {
  deadline: { chip: "bg-event-deadline/12 text-event-deadline border-event-deadline/25", dot: "bg-event-deadline" },
  interview: { chip: "bg-event-interview/12 text-event-interview border-event-interview/25", dot: "bg-event-interview" },
  followup: { chip: "bg-event-followup/15 text-event-followup border-event-followup/30", dot: "bg-event-followup" },
};

export function EventChip({ type, className }: { type: EventType; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide", EVENT_STYLES[type].chip, className)}>
      {EVENT_LABEL[type]}
    </span>
  );
}

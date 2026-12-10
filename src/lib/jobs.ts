import { demoAccountOptions, useDemo } from "./demo";
import { useSuspenseQuery } from "@tanstack/react-query";
import { loadAccount } from "./account.functions";
import { format, parseISO, isBefore, startOfDay, differenceInCalendarDays } from "date-fns";

export const STATUSES = ["Interested", "Applied", "Under Review", "Interview", "Assessment", "Offer", "Rejected", "Withdrawn", "Offer Received"] as const;
export type Status = (typeof STATUSES)[number];

export interface InterviewNotes {
  time: string;
  preparation: string;
  questions: string;
  takeaways: string;
}

export interface Application {
  id: string;
  company: string;
  title: string;
  location: string;
  applicationDate: string; // yyyy-MM-dd
  deadline: string;
  jobUrl: string;
  status: Status;
  followUpDate: string;
  followUpDone: boolean;
  interviewDate: string;
  cvUrl: string;
  coverLetterUrl: string;
  notes: string;
  interview: InterviewNotes;
  createdAt: number;
  source?: "manual" | "gmail";
  gmailMessageIds?: string[];
  gmailThreadIds?: string[];
  detectedAt?: string;
}

export type ApplicationInput = Omit<Application, "id" | "createdAt" | "interview" | "followUpDone"> &
  Partial<Pick<Application, "interview" | "followUpDone">>;

export const emptyInterview = (): InterviewNotes => ({ time: "", preparation: "", questions: "", takeaways: "" });
export const accountOptions = { queryKey: ['account'], queryFn: async () => {
  const account = await loadAccount();
  return { ...account, applications: account.applications as unknown as Application[] };
}, staleTime: 30_000 };
export function useAccountOptions(): {
  queryKey: readonly string[];
  queryFn: () => Promise<Awaited<ReturnType<typeof demoAccountOptions.queryFn>>>;
  staleTime: number;
} {
  return useDemo() ? demoAccountOptions : accountOptions;
}
export function useApplications(): Application[] {
  return useSuspenseQuery(useAccountOptions()).data.applications as unknown as Application[];
}

// ---------- helpers ----------
export const todayISO = () => format(new Date(), "yyyy-MM-dd");
export const fmtDate = (d: string) => (d ? format(parseISO(d), "d MMM yyyy") : "—");

export type EventType = "deadline" | "interview" | "followup";
export interface JobEvent {
  type: EventType;
  date: string;
  app: Application;
  overdue: boolean;
  daysAway: number;
}

export const EVENT_LABEL: Record<EventType, string> = {
  deadline: "Deadline",
  interview: "Interview / Assessment",
  followup: "Follow-up",
};

export function getEvents(apps: Application[]): JobEvent[] {
  const today = startOfDay(new Date());
  const out: JobEvent[] = [];
  for (const app of apps) {
    const push = (type: EventType, date: string) => {
      if (!date) return;
      const d = parseISO(date);
      out.push({ type, date, app, overdue: isBefore(d, today), daysAway: differenceInCalendarDays(d, today) });
    };
    if (app.deadline && !["Rejected", "Withdrawn", "Offer", "Offer Received"].includes(app.status)) push("deadline", app.deadline);
    if (app.interviewDate) push("interview", app.interviewDate);
    if (app.followUpDate && !app.followUpDone) push("followup", app.followUpDate);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** All events regardless of completion — for the calendar. */
export function getAllEvents(apps: Application[]): JobEvent[] {
  const today = startOfDay(new Date());
  const out: JobEvent[] = [];
  for (const app of apps) {
    (
      [
        ["deadline", app.deadline],
        ["interview", app.interviewDate],
        ["followup", app.followUpDate],
      ] as const
    ).forEach(([type, date]) => {
      if (!date) return;
      const d = parseISO(date);
      out.push({ type, date, app, overdue: isBefore(d, today), daysAway: differenceInCalendarDays(d, today) });
    });
  }
  return out;
}

export function nextImportantDate(app: Application): JobEvent | undefined {
  return getEvents([app]).find((e) => !e.overdue) ?? getEvents([app])[0];
}

export function getSummary(apps: Application[]) {
  return {
    total: apps.length,
    interviews: apps.filter((a) => a.status === "Interview").length,
    offers: apps.filter((a) => a.status === "Offer" || a.status === "Offer Received").length,
    pending: apps.filter((a) => a.status === "Applied" || a.status === "Interested").length,
    underReview: apps.filter((a) => a.status === "Under Review").length,
    rejected: apps.filter((a) => a.status === "Rejected").length,
  };
}

export function getMonthly(apps: Application[]) {
  const map = new Map<string, { month: string; applications: number; interviews: number; offers: number; rejected: number }>();
  for (const a of apps) {
    if (!a.applicationDate) continue;
    const key = a.applicationDate.slice(0, 7);
    const row = map.get(key) ?? { month: key, applications: 0, interviews: 0, offers: 0, rejected: 0 };
    if (a.status !== "Interested") row.applications++;
    if (a.status === "Interview" || a.interviewDate) row.interviews++;
    if (a.status === "Offer" || a.status === "Offer Received") row.offers++;
    if (a.status === "Rejected") row.rejected++;
    map.set(key, row);
  }
  return [...map.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((r) => ({ ...r, label: format(parseISO(r.month + "-01"), "MMM yyyy") }));
}

export function getStatusDistribution(apps: Application[]) {
  return STATUSES.map((s) => ({ status: s, count: apps.filter((a) => a.status === s).length }));
}

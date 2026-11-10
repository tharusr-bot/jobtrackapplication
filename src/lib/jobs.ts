import { useSyncExternalStore } from "react";
import { format, parseISO, isBefore, startOfDay, differenceInCalendarDays } from "date-fns";

export const STATUSES = ["Interested", "Applied", "Interview", "Rejected", "Offer Received"] as const;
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
}

export type ApplicationInput = Omit<Application, "id" | "createdAt" | "interview" | "followUpDone"> &
  Partial<Pick<Application, "interview" | "followUpDone">>;

const KEY = "jobtrack.applications.v1";
const EMPTY: Application[] = [];
let cache: Application[] | null = null;
const listeners = new Set<() => void>();

export const emptyInterview = (): InterviewNotes => ({ time: "", preparation: "", questions: "", takeaways: "" });

function read(): Application[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Application[]) : [];
    cache = parsed.map((a) => ({ ...a, interview: { ...emptyInterview(), ...(a.interview ?? {}) } }));
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Application[]) {
  cache = next;
  window.localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useApplications(): Application[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const jobStore = {
  add(input: ApplicationInput): Application {
    const app: Application = {
      ...input,
      id: uid(),
      createdAt: Date.now(),
      followUpDone: input.followUpDone ?? false,
      interview: input.interview ?? emptyInterview(),
    };
    write([app, ...read()]);
    return app;
  },
  update(id: string, patch: Partial<Application>) {
    write(read().map((a) => (a.id === id ? { ...a, ...patch } : a)));
  },
  remove(id: string) {
    write(read().filter((a) => a.id !== id));
  },
};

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
  interview: "Interview",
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
    if (app.deadline && app.status === "Interested") push("deadline", app.deadline);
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
    offers: apps.filter((a) => a.status === "Offer Received").length,
    pending: apps.filter((a) => a.status === "Applied" || a.status === "Interested").length,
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
    if (a.status === "Offer Received") row.offers++;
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

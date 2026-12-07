import { describe, expect, it } from "vitest";
import { getSummary, getEvents, emptyInterview, type Application } from "@/lib/jobs";

const mk = (p: Partial<Application>): Application => ({
  id: Math.random().toString(), company: "C", title: "T", location: "", applicationDate: "2026-01-10",
  deadline: "", jobUrl: "", status: "Applied", followUpDate: "", followUpDone: false, interviewDate: "",
  cvUrl: "", coverLetterUrl: "", notes: "", interview: emptyInterview(), createdAt: 0, ...p,
});

describe("job stats", () => {
  it("counts totals, interviews, offers and pending", () => {
    const s = getSummary([mk({ status: "Applied" }), mk({ status: "Interview" }), mk({ status: "Offer Received" }), mk({ status: "Rejected" }), mk({ status: "Under Review" }), mk({ status: "Offer" })]);
    expect(s).toEqual({ total: 6, interviews: 1, offers: 2, pending: 1, underReview: 1, rejected: 1 });
  });
  it("hides completed follow-ups and flags overdue ones", () => {
    const ev = getEvents([mk({ followUpDate: "2000-01-01" }), mk({ followUpDate: "2000-01-01", followUpDone: true })]);
    expect(ev).toHaveLength(1);
    expect(ev[0]?.overdue).toBe(true);
  });
});

describe("deadline events", () => {
  it("shows deadlines for open applications but not closed ones", () => {
    expect(getEvents([mk({ deadline: "2099-01-01", status: "Applied" })]).some(e => e.type === "deadline")).toBe(true);
    expect(getEvents([mk({ deadline: "2099-01-01", status: "Rejected" })]).some(e => e.type === "deadline")).toBe(false);
  });
});

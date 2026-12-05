import { emptyInterview, type Application, type Status } from './jobs';

export const AUTOMATION_CONFIDENCE_THRESHOLD = 0.85;
export const AUTOMATION_STATUSES = ['Applied', 'Under Review', 'Interview', 'Assessment', 'Offer', 'Rejected', 'Withdrawn'] as const;

export interface RecruitmentExtraction {
  isRecruitment: boolean;
  company: string;
  jobTitle: string;
  applicationDate: string;
  location: string;
  jobUrl: string;
  status: Status | '';
  interviewDate: string;
  confidence: number;
  requiresReview: boolean;
  reason: string;
}

export type DetectionPlan =
  | { action: 'ignore'; reason: string }
  | { action: 'review'; reason: string; application?: Application }
  | { action: 'create'; reason: string }
  | { action: 'update'; reason: string; application: Application };

export const normalizeJobText = (value: string) => value.toLowerCase().replace(/[^a-z0-9åäö]+/gi, ' ').trim();

function titleSimilarity(a: string, b: string) {
  const left = new Set(normalizeJobText(a).split(' ').filter(Boolean));
  const right = new Set(normalizeJobText(b).split(' ').filter(Boolean));
  if (!left.size || !right.size) return 0;
  const shared = [...left].filter(token => right.has(token)).length;
  return shared / Math.max(left.size, right.size);
}

export function findMatchingApplications(extraction: Pick<RecruitmentExtraction, 'company' | 'jobTitle'>, applications: Application[], threadId = '') {
  const threadMatches = threadId ? applications.filter(app => app.gmailThreadIds?.includes(threadId)) : [];
  if (threadMatches.length) return threadMatches;
  const company = normalizeJobText(extraction.company);
  return applications.filter(app => normalizeJobText(app.company) === company && titleSimilarity(app.title, extraction.jobTitle) >= 0.6);
}

export function planDetection(extraction: RecruitmentExtraction, applications: Application[], threadId = ''): DetectionPlan {
  if (!extraction.isRecruitment) return { action: 'ignore', reason: 'Not recruitment-related' };
  const matches = findMatchingApplications(extraction, applications, threadId);
  const matched = matches.length === 1 ? matches[0] : undefined;
  if (extraction.requiresReview || extraction.confidence < AUTOMATION_CONFIDENCE_THRESHOLD) {
    return { action: 'review', reason: extraction.reason || 'The email is uncertain', ...(matched ? { application: matched } : {}) };
  }
  if (!extraction.company || !extraction.jobTitle) return { action: 'review', reason: 'Company or job title is missing', ...(matched ? { application: matched } : {}) };
  if (matches.length > 1) return { action: 'review', reason: 'More than one application matches this email' };
  if (!extraction.status) return { action: 'review', reason: 'The application status is ambiguous', ...(matched ? { application: matched } : {}) };
  if (matched) {
    const hasNewInterview = Boolean(extraction.interviewDate && extraction.interviewDate !== matched.interviewDate);
    if (matched.status === extraction.status && !hasNewInterview) return { action: 'ignore', reason: 'No application changes detected' };
    return { action: 'update', reason: extraction.reason || 'Confirmed status update', application: matched };
  }
  return { action: 'create', reason: extraction.reason || 'Confirmed job application email' };
}

export function buildDetectedApplication(extraction: RecruitmentExtraction, messageId: string, threadId: string, fallbackDate: string): Application {
  return {
    id: crypto.randomUUID(),
    company: extraction.company,
    title: extraction.jobTitle,
    location: extraction.location,
    applicationDate: extraction.applicationDate || fallbackDate,
    deadline: '',
    jobUrl: extraction.jobUrl,
    status: extraction.status || 'Applied',
    followUpDate: '',
    followUpDone: false,
    interviewDate: extraction.interviewDate,
    cvUrl: '',
    coverLetterUrl: '',
    notes: '',
    interview: emptyInterview(),
    createdAt: Date.now(),
    source: 'gmail',
    gmailMessageIds: [messageId],
    gmailThreadIds: threadId ? [threadId] : [],
    detectedAt: new Date().toISOString(),
  };
}

export function mergeDetectedApplication(application: Application, extraction: RecruitmentExtraction, messageId: string, threadId: string): Application {
  return {
    ...application,
    status: extraction.status || application.status,
    location: application.location || extraction.location,
    jobUrl: application.jobUrl || extraction.jobUrl,
    interviewDate: extraction.interviewDate || application.interviewDate,
    source: application.source ?? 'gmail',
    gmailMessageIds: [...new Set([...(application.gmailMessageIds ?? []), messageId])],
    gmailThreadIds: [...new Set([...(application.gmailThreadIds ?? []), ...(threadId ? [threadId] : [])])],
    detectedAt: new Date().toISOString(),
  };
}

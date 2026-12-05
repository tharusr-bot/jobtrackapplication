import { describe, expect, it } from 'vitest';
import { AUTOMATION_CONFIDENCE_THRESHOLD, buildDetectedApplication, findMatchingApplications, mergeDetectedApplication, planDetection, type RecruitmentExtraction } from '@/lib/automation';
import { emptyInterview, type Application } from '@/lib/jobs';

const application = (patch: Partial<Application> = {}): Application => ({
  id: 'app-1', company: 'Supercell', title: 'Data Analyst', location: '', applicationDate: '2026-12-01', deadline: '', jobUrl: '',
  status: 'Applied', followUpDate: '', followUpDone: false, interviewDate: '', cvUrl: '', coverLetterUrl: '', notes: '',
  interview: emptyInterview(), createdAt: 0, ...patch,
});
const extraction = (patch: Partial<RecruitmentExtraction> = {}): RecruitmentExtraction => ({
  isRecruitment: true, company: 'Supercell', jobTitle: 'Data Analyst', applicationDate: '2026-12-01', location: 'Helsinki',
  jobUrl: '', status: 'Applied', interviewDate: '', confidence: 0.95, requiresReview: false, reason: 'Clear confirmation', ...patch,
});

describe('Gmail automation decisions', () => {
  it('creates a high-confidence application confirmation', () => {
    expect(planDetection(extraction(), []).action).toBe('create');
  });
  it('holds low-confidence emails for user review', () => {
    const plan = planDetection(extraction({ confidence: AUTOMATION_CONFIDENCE_THRESHOLD - 0.01, status: 'Rejected' }), []);
    expect(plan.action).toBe('review');
  });
  it('does not automatically apply an ambiguous status', () => {
    const plan = planDetection(extraction({ status: '', requiresReview: true }), [application()]);
    expect(plan.action).toBe('review');
  });
  it('ignores unrelated promotional emails', () => {
    expect(planDetection(extraction({ isRecruitment: false }), []).action).toBe('ignore');
  });
  it('updates a matched application when a rejection arrives', () => {
    const plan = planDetection(extraction({ status: 'Rejected' }), [application()]);
    expect(plan).toMatchObject({ action: 'update', application: { id: 'app-1' } });
  });
  it('deduplicates another message in an unchanged email thread', () => {
    const app = application({ gmailThreadIds: ['thread-1'] });
    expect(planDetection(extraction(), [app], 'thread-1').action).toBe('ignore');
  });
  it('asks for review when several applications match', () => {
    const apps = [application(), application({ id: 'app-2', title: 'Senior Data Analyst' })];
    expect(planDetection(extraction(), apps).action).toBe('review');
  });
  it('matches titles with shared meaningful words', () => {
    expect(findMatchingApplications(extraction({ jobTitle: 'Senior Data Analyst' }), [application()])).toHaveLength(1);
  });
  it('merges an offer and preserves private existing fields', () => {
    const merged = mergeDetectedApplication(application({ cvUrl: 'https://example.com/private', notes: 'Keep me' }), extraction({ status: 'Offer' }), 'message-2', 'thread-2');
    expect(merged.status).toBe('Offer');
    expect(merged.cvUrl).toBe('https://example.com/private');
    expect(merged.notes).toBe('Keep me');
    expect(merged.gmailMessageIds).toEqual(['message-2']);
  });
  it('builds detected records with the email date fallback', () => {
    const app = buildDetectedApplication(extraction({ applicationDate: '' }), 'message-1', 'thread-1', '2026-12-05');
    expect(app.applicationDate).toBe('2026-12-05');
    expect(app.source).toBe('gmail');
  });
});

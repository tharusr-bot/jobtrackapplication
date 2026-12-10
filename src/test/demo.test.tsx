import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoContext, createDemoApplications, demoAccountOptions, readDemoApplications, saveDemoApplications } from '@/lib/demo';
import { useJobStore } from '@/lib/use-job-store';
import { accountOptions, getSummary, type ApplicationInput } from '@/lib/jobs';

const cloud = vi.hoisted(() => ({ from: vi.fn(), getUser: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: cloud.from, auth: { getUser: cloud.getUser } } }));
vi.mock('@/lib/account.functions', () => ({ loadAccount: vi.fn() }));

describe('isolated visitor demo', () => {
  beforeEach(() => { sessionStorage.clear(); vi.clearAllMocks(); });
  function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const applications = createDemoApplications();
    client.setQueryData(demoAccountOptions.queryKey, { profile: { id: 'demo', display_name: 'Demo visitor', avatar_url: '', location: '' }, applications });
    client.setQueryData(accountOptions.queryKey, { profile: { id: 'real-owner' }, applications: [{ id: 'private-record', company: 'Private company' }] });
    const privateData = client.getQueryData(accountOptions.queryKey);
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}><DemoContext.Provider value={true}>{children}</DemoContext.Provider></QueryClientProvider>;
    return { ...renderHook(() => useJobStore(), { wrapper }), client, privateData };
  }
  it('starts with seven applications in different statuses and accurate statistics', () => {
    const apps = createDemoApplications(new Date(2026, 11, 10));
    expect(apps).toHaveLength(7);
    expect(new Set(apps.map(app => app.status)).size).toBe(7);
    expect(getSummary(apps)).toEqual({ total: 7, interviews: 1, offers: 1, pending: 2, underReview: 1, rejected: 1 });
  });
  it('keeps visitor records separate in each tab storage', () => {
    const otherTab = { getItem: () => null };
    saveDemoApplications([], sessionStorage);
    expect(readDemoApplications(sessionStorage)).toEqual([]);
    expect(readDemoApplications(otherTab)).toHaveLength(7);
  });
  it('allows adding without authentication or any Cloud write', async () => {
    const { result, client, privateData } = setup();
    const input: ApplicationInput = { company: 'Visitor company', title: 'Developer', location: '', status: 'Applied', applicationDate: '2026-12-10', deadline: '', jobUrl: '', followUpDate: '', interviewDate: '', cvUrl: '', coverLetterUrl: '', notes: '' };
    await act(async () => { expect(await result.current.add(input)).toBe(true); });
    expect(readDemoApplications(sessionStorage)).toHaveLength(8);
    expect(cloud.from).not.toHaveBeenCalled();
    expect(cloud.getUser).not.toHaveBeenCalled();
    expect(client.getQueryData(accountOptions.queryKey)).toBe(privateData);
  });
  it('edits and updates statuses only in the demo', async () => {
    const { result, client, privateData } = setup();
    await act(async () => { expect(await result.current.update('demo-1', { company: 'Edited company', status: 'Offer' })).toBe(true); });
    await waitFor(() => expect(readDemoApplications(sessionStorage).find(app => app.id === 'demo-1')).toMatchObject({ company: 'Edited company', status: 'Offer' }));
    expect(cloud.from).not.toHaveBeenCalled();
    expect(client.getQueryData(accountOptions.queryKey)).toBe(privateData);
  });
  it('deletes only demo records and preserves an empty demo on refresh', async () => {
    const { result, client, privateData } = setup();
    for (const app of createDemoApplications()) await act(async () => { expect(await result.current.remove(app.id)).toBe(true); });
    expect(readDemoApplications(sessionStorage)).toEqual([]);
    expect(cloud.from).not.toHaveBeenCalled();
    expect(client.getQueryData(accountOptions.queryKey)).toBe(privateData);
  });
});
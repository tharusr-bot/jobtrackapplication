import { createContext, useContext } from 'react';
import { addDays, format } from 'date-fns';
import type { Application, Status } from './jobs';

export const DemoContext = createContext(false);
export const useDemo = () => useContext(DemoContext);
export const DEMO_STORAGE_KEY = 'jobtrack.demo.applications.v1';
export const DEMO_QUERY_KEY = ['demo-account'] as const;

export function createDemoApplications(now = new Date()): Application[] {
  const date = (offset: number) => format(addDays(now, offset), 'yyyy-MM-dd');
  const samples: { company: string; title: string; location: string; status: Status }[] = [
    { company: 'Northstar Labs', title: 'Frontend Developer', location: 'London, UK', status: 'Applied' },
    { company: 'Maple Studio', title: 'Product Designer', location: 'Toronto, Canada', status: 'Interview' },
    { company: 'Atlas Digital', title: 'Data Analyst', location: 'Remote', status: 'Under Review' },
    { company: 'Brightside', title: 'Software Engineer', location: 'Berlin, Germany', status: 'Offer' },
    { company: 'Evergreen Systems', title: 'QA Engineer', location: 'Amsterdam, Netherlands', status: 'Rejected' },
    { company: 'Harbor Technologies', title: 'Business Analyst', location: 'Remote', status: 'Assessment' },
    { company: 'Orbit Works', title: 'UX Researcher', location: 'Stockholm, Sweden', status: 'Interested' },
  ];
  return samples.map((sample, index) => ({
    ...sample, id: `demo-${index + 1}`, createdAt: addDays(now, -index - 2).getTime(),
    applicationDate: date(-index - 2), deadline: sample.status === 'Interested' ? date(6) : '',
    followUpDate: sample.status === 'Applied' ? date(2) : '', followUpDone: false,
    interviewDate: ['Interview', 'Assessment'].includes(sample.status) ? date(index + 2) : '',
    jobUrl: '', cvUrl: '', coverLetterUrl: '', notes: '',
    interview: { time: '', preparation: '', questions: '', takeaways: '' }, source: 'manual',
  }));
}

export function readDemoApplications(storage: Pick<Storage, 'getItem'>): Application[] {
  try {
    const raw = storage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(row => row && typeof row.id === 'string' && typeof row.company === 'string' && typeof row.applicationDate === 'string' && row.interview)) return parsed as Application[];
    }
  } catch { /* Storage can be unavailable; the demo still works in memory. */ }
  return createDemoApplications();
}

export function saveDemoApplications(applications: Application[], storage: Pick<Storage, 'setItem'>) {
  storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(applications));
}

export const demoAccountOptions = {
  queryKey: DEMO_QUERY_KEY,
  queryFn: async () => ({
    profile: { id: 'demo', display_name: 'Demo visitor', avatar_url: '', location: '' },
    applications: readDemoApplications(sessionStorage),
  }),
  staleTime: Infinity,
};

export const demoPaths = {
  '/dashboard': '/demo/dashboard', '/applications': '/demo/applications',
  '/applications/$id': '/demo/applications/$id', '/events': '/demo/events',
  '/calendar': '/demo/calendar', '/statistics': '/demo/statistics',
} as const;
export function useTrackerPath() {
  const demo = useDemo();
  return <T extends keyof typeof demoPaths>(path: T): T | (typeof demoPaths)[T] => demo ? demoPaths[path] : path;
}

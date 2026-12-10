import { useDemo, demoAccountOptions, saveDemoApplications } from './demo';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { accountOptions, emptyInterview, useApplications, type Application, type ApplicationInput } from './jobs';
import { toast } from 'sonner';

export function useJobStore() {
  const queryClient = useQueryClient();
  const apps = useApplications();
  const demo = useDemo();
  function saveDemo(change: (current: Application[]) => Application[]) {
    const current = queryClient.getQueryData<Awaited<ReturnType<typeof demoAccountOptions.queryFn>>>(demoAccountOptions.queryKey);
    const applications = change(current?.applications ?? apps);
    try { saveDemoApplications(applications, sessionStorage); } catch { /* Keep memory-only demo usable. */ }
    queryClient.setQueryData(demoAccountOptions.queryKey, { profile: current?.profile ?? { id: 'demo', display_name: 'Demo visitor', avatar_url: '', location: '' }, applications });
  }
  async function perform(action: () => Promise<void>) {
    try {
      await action();
      if (demo) return true;
      await queryClient.invalidateQueries({ queryKey: accountOptions.queryKey });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save. Please try again.');
      return false;
    }
  }
  async function owner() {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error('Please sign in again.');
    return data.user.id;
  }
  return {
    add: (input: ApplicationInput) => perform(async () => {
      const app: Application = { ...input, id: crypto.randomUUID(), createdAt: Date.now(), followUpDone: input.followUpDone ?? false, interview: input.interview ?? emptyInterview(), source: input.source ?? 'manual' };
      if (demo) { saveDemo(current => [...current, app]); return; }
      const { error } = await supabase.from('applications').insert({ id: app.id, user_id: await owner(), data: app as unknown as NonNullable<Json> });
      if (error) throw error;
    }),
    update: (id: string, patch: Partial<Application>) => perform(async () => {
      const existing = apps.find(a => a.id === id);
      if (!existing) throw new Error('Application not found.');
      if (demo) { saveDemo(current => current.map(app => app.id === id ? { ...app, ...patch, id } : app)); return; }
      const { error } = await supabase.from('applications').update({ data: { ...existing, ...patch, id } as unknown as NonNullable<Json> }).eq('id', id).eq('user_id', await owner());
      if (error) throw error;
    }),
    remove: (id: string) => perform(async () => {
      if (demo) { saveDemo(current => current.filter(app => app.id !== id)); return; }
      const { error } = await supabase.from('applications').delete().eq('id', id).eq('user_id', await owner());
      if (error) throw error;
    }),
  };
}
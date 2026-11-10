import { createFileRoute, redirect, Outlet } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { accountOptions } from '@/lib/jobs';
import { AppShell } from '@/components/jobs/AppShell';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: '/auth' });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(accountOptions),
  component: () => <AppShell><Outlet /></AppShell>,
});
import { createFileRoute, Outlet } from '@tanstack/react-router';
import { DemoContext, demoAccountOptions } from '@/lib/demo';
import { AppShell } from '@/components/jobs/AppShell';

export const Route = createFileRoute('/demo')({
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(demoAccountOptions),
  component: DemoLayout,
});
function DemoLayout() {
  return <DemoContext.Provider value={true}><AppShell><Outlet /></AppShell></DemoContext.Provider>;
}

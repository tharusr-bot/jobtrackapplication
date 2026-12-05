import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Check, Link2, LoaderCircle, Mail, PlugZap, RefreshCw, Trash2, Unplug } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/jobs/AppShell';
import { Panel } from '@/components/jobs/Panel';
import { AutomationActivity } from '@/components/jobs/AutomationActivity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { accountOptions, STATUSES, useAutomation, type Status } from '@/lib/jobs';
import { completeGmailConnect, disconnectGmail, getGmailStatus, startGmailConnect } from '@/lib/gmail-oauth.functions';
import { confirmEmailDetection, dismissEmailDetection, syncGmailApplications } from '@/lib/automation.functions';

const gmailStatusOptions = { queryKey: ['gmail-status'], queryFn: () => getGmailStatus(), staleTime: 10_000 };

export const Route = createFileRoute('/_authenticated/automation')({
  head: () => ({ meta: [
    { title: 'Email Automation – JobTrack' },
    { name: 'description', content: 'Connect Gmail, detect recruitment emails, and review automatic job application updates.' },
    { property: 'og:title', content: 'Email Automation – JobTrack' },
    { property: 'og:description', content: 'Optional private Gmail detection with confident updates and manual review.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(gmailStatusOptions),
  component: AutomationPage,
});

function waitForOAuthCompletion(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    let poll: number | undefined;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      if (poll !== undefined) window.clearInterval(poll);
    };
    const onMessage = (event: MessageEvent) => {
      const type = event.data?.type;
      if (event.origin !== window.location.origin || event.source !== popup || event.data?.connectorId !== 'google_mail' || (type !== 'appUserConnectorOAuthComplete' && type !== 'appUserConnectorOAuthFailed')) return;
      cleanup();
      if (type === 'appUserConnectorOAuthComplete') resolve(typeof event.data?.code === 'string' ? event.data.code : null);
      else { popup.close(); reject(new Error('Google connection failed.')); }
    };
    window.addEventListener('message', onMessage);
    poll = window.setInterval(() => {
      if (!popup.closed) return;
      cleanup();
      reject(new Error('Google connection window closed before completion.'));
    }, 500);
  });
}

function AutomationPage() {
  const { data: status } = useSuspenseQuery(gmailStatusOptions);
  const { detections, activities } = useAutomation();
  const client = useQueryClient();
  const [busy, setBusy] = useState<'connect' | 'sync' | 'disconnect' | null>(null);
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: accountOptions.queryKey }),
      client.invalidateQueries({ queryKey: gmailStatusOptions.queryKey }),
    ]);
  };
  async function connect() {
    const popup = window.open('', 'jobtrack-gmail-oauth', 'width=600,height=720');
    if (!popup) { toast.error('Allow popups to connect Gmail.'); return; }
    setBusy('connect');
    try {
      const { authorizationUrl } = await startGmailConnect();
      const completion = waitForOAuthCompletion(popup);
      popup.location.href = authorizationUrl;
      const code = await completion;
      if (!code) throw new Error('Google did not allow offline access. Enable offline access on the Google connector to use automatic sync.');
      const result = await completeGmailConnect({ data: { code } });
      await refresh();
      toast.success(status.connected ? 'Reconnected to Gmail' : `Connected to Gmail${result.emailAddress ? ` as ${result.emailAddress}` : ''}`);
    } catch (error) {
      popup.close();
      toast.error(error instanceof Error ? error.message : 'Could not connect Gmail.');
    } finally { setBusy(null); }
  }
  async function sync() {
    setBusy('sync');
    try {
      const result = await syncGmailApplications();
      await refresh();
      toast.success(`Sync complete: ${result.created} added, ${result.updated} updated, ${result.review} to review`);
    } catch (error) {
      await refresh();
      toast.error(error instanceof Error ? error.message : 'Gmail sync failed.');
    } finally { setBusy(null); }
  }
  async function disconnect() {
    setBusy('disconnect');
    try {
      await disconnectGmail();
      await refresh();
      toast.success('Gmail disconnected. Automatic synchronisation is off.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not disconnect Gmail.'); }
    finally { setBusy(null); }
  }
  return <>
    <PageHeader title="Email Automation" subtitle="Optionally detect job application updates from your own Gmail account." />
    <div className="grid gap-6 lg:grid-cols-3">
      <Panel title="Gmail connection" className="lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary"><Mail /></span>
            <div>
              <p className="font-semibold">{status.connected ? 'Connected' : status.reconnectRequired ? 'Reconnect needed' : 'Not connected'}</p>
              <p className="mt-1 text-sm text-muted-foreground">{status.connected ? status.emailAddress : status.reconnectRequired ? 'Your Gmail access needs to be renewed.' : status.configured ? 'Connect your mailbox only if you want automatic detection.' : 'Gmail connection is not configured for this app yet.'}</p>
              {status.lastSyncAt && <p className="mt-1 text-xs text-muted-foreground">Last sync: {new Date(status.lastSyncAt).toLocaleString()}</p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!status.connected && <Button disabled={!status.configured || busy !== null} onClick={() => void connect()}>{busy === 'connect' ? <LoaderCircle className="animate-spin" /> : <Link2 />}{status.reconnectRequired ? 'Reconnect Gmail' : 'Connect Gmail'}</Button>}
            {status.connected && <Button variant="outline" disabled={busy !== null} onClick={() => void sync()}>{busy === 'sync' ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}Sync now</Button>}
            {status.connected && <Button variant="ghost" disabled={busy !== null} onClick={() => void disconnect()}>{busy === 'disconnect' ? <LoaderCircle className="animate-spin" /> : <Unplug />}Disconnect</Button>}
          </div>
        </div>
        <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">JobTrack requests read-only Gmail access. It scans recent likely recruitment emails only when you choose Sync now; it does not send, delete, or modify your emails.</p>
      </Panel>
      <Panel title="Future sources">
        <PlugZap className="mb-3 text-primary" />
        <p className="text-sm text-muted-foreground">Browser-extension and recruitment-platform sources can be added later. Those integrations are not active, and JobTrack does not claim to detect external website submissions.</p>
      </Panel>
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-3">
      <Panel title={`Review detections${detections.length ? ` (${detections.length})` : ''}`} className="xl:col-span-2">
        {detections.length ? <div className="space-y-4">{detections.map(item => <ReviewCard key={item.id} item={item} onDone={refresh} />)}</div> : <p className="py-10 text-center text-sm text-muted-foreground">No uncertain emails need your review.</p>}
      </Panel>
      <Panel title="Automation activity"><AutomationActivity items={activities.slice(0, 10)} /></Panel>
    </div>
  </>;
}

type Detection = ReturnType<typeof useAutomation>['detections'][number];
function ReviewCard({ item, onDone }: { item: Detection; onDone: () => Promise<void> }) {
  const [form, setForm] = useState({ company: item.company, title: item.job_title, status: (item.detected_status || 'Applied') as Status, location: item.location, jobUrl: item.job_url, applicationDate: item.received_at?.slice(0, 10) ?? '', interviewDate: '' });
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm(current => ({ ...current, [key]: value }));
  async function confirm() {
    setBusy(true);
    try {
      await confirmEmailDetection({ data: { id: item.id, ...form } });
      await onDone();
      toast.success('Detection confirmed');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not confirm detection.'); }
    finally { setBusy(false); }
  }
  async function dismiss() {
    setBusy(true);
    try {
      await dismissEmailDetection({ data: { id: item.id } });
      await onDone();
      toast.success('Detection dismissed');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not dismiss detection.'); }
    finally { setBusy(false); }
  }
  return <article className="rounded-lg border p-4">
    <p className="text-xs text-muted-foreground">{item.sender} · {item.subject}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <Field label="Company" value={form.company} onChange={value => set('company', value)} />
      <Field label="Job title" value={form.title} onChange={value => set('title', value)} />
      <Field label="Location" value={form.location} onChange={value => set('location', value)} />
      <Field label="Application date" type="date" value={form.applicationDate} onChange={value => set('applicationDate', value)} />
      <Field label="Job URL" value={form.jobUrl} onChange={value => set('jobUrl', value)} />
      <div className="space-y-1.5"><Label>Status</Label><Select value={form.status} onValueChange={value => set('status', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select></div>
    </div>
    <div className="mt-4 flex gap-2"><Button size="sm" disabled={busy} onClick={() => void confirm()}><Check />Confirm</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => void dismiss()}><Trash2 />Dismiss</Button></div>
  </article>;
}
function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <div className="space-y-1.5"><Label>{label}</Label><Input type={type} value={value} onChange={event => onChange(event.target.value)} /></div>;
}

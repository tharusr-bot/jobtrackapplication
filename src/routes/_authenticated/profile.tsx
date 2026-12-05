import { createFileRoute } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ProfilePhotoEditor } from '@/components/jobs/ProfilePhotoEditor';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { accountOptions, type Application } from '@/lib/jobs';
import { PageHeader } from '@/components/jobs/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export const Route = createFileRoute('/_authenticated/profile')({
  head: () => ({ meta: [{ title: 'Personal Profile – JobTrack' }, { name: 'description', content: 'Manage your personal JobTrack profile.' }, { property: 'og:title', content: 'Personal Profile – JobTrack' }, { property: 'og:description', content: 'Your private account details.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Profile,
});
function Profile() {
  const { data } = useSuspenseQuery(accountOptions);
  const client = useQueryClient();
  const [name, setName] = useState(data.profile.display_name);
  const [location, setLocation] = useState(data.profile.location);
  const [busy, setBusy] = useState(false);
  const [legacy, setLegacy] = useState<Application[]>([]);
  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('jobtrack.applications.v1') ?? '[]');
      if (Array.isArray(parsed)) setLegacy(parsed);
    } catch { /* Keep malformed local data untouched. */ }
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.from('profiles').update({ display_name: name.trim(), location: location.trim() }).eq('id', data.profile.id);
    if (error) toast.error(error.message);
    else { await client.invalidateQueries({ queryKey: accountOptions.queryKey }); toast.success('Profile saved'); }
    setBusy(false);
  }
  async function importApps() {
    setBusy(true);
    const rows = legacy.map(app => {
      const id = crypto.randomUUID();
      return { id, user_id: data.profile.id, data: { ...app, id } as unknown as NonNullable<Json> };
    });
    const { error } = await supabase.from('applications').insert(rows);
    if (error) toast.error(error.message);
    else { localStorage.removeItem('jobtrack.applications.v1'); setLegacy([]); await client.invalidateQueries({ queryKey: accountOptions.queryKey }); toast.success('Applications imported'); }
    setBusy(false);
  }
  return <><PageHeader title="Personal profile" />
    <div className="max-w-lg">
      <ProfilePhotoEditor userId={data.profile.id} name={data.profile.display_name} path={data.profile.avatar_url} />
      <form onSubmit={save} className="space-y-5"><div className="space-y-2"><Label htmlFor="profile-name">Display name</Label><Input id="profile-name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="profile-location">Location</Label><Input id="profile-location" maxLength={200} value={location} onChange={e => setLocation(e.target.value)} /></div><Button disabled={busy}>Save Profile</Button></form>
      {legacy.length > 0 && <div className="mt-8 border-t pt-6"><h2 className="mb-2 font-semibold">Applications saved in this browser</h2><p className="mb-4 text-sm text-muted-foreground">Move these {legacy.length} applications into this account only if they belong to you.</p><Button variant="outline" disabled={busy} onClick={importApps}><Download /> Import My Applications</Button></div>}
    </div>
  </>;
}
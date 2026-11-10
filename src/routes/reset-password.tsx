import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [{ title: 'Reset Password – JobTrack' }, { name: 'description', content: 'Securely reset your JobTrack password.' }, { property: 'og:title', content: 'Reset Password – JobTrack' }, { property: 'og:description', content: 'Choose a new password for your account.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Reset,
});
function Reset() {
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (params.get('type') !== 'recovery') return;
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    if (!access_token || !refresh_token) return;
    void supabase.auth.setSession({ access_token, refresh_token }).then(async ({ error }) => {
      if (error) return;
      const { data } = await supabase.auth.getUser();
      setValid(!!data.user);
    });
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setError(error.message);
    else { await supabase.auth.signOut(); setDone(true); }
    setBusy(false);
  }
  return <main className="flex min-h-svh items-center justify-center px-5 py-10"><div className="w-full max-w-sm space-y-5"><h1 className="text-3xl font-bold">JobTrack</h1><h2 className="text-xl font-semibold">Reset password</h2>
    {done ? <p role="status">Your password has been updated.</p> : valid ? <form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button className="w-full" disabled={busy}>Save New Password</Button></form> : <p>This reset link is invalid or expired. Request a new one from the login page.</p>}
    <Button variant="link" asChild><Link to="/auth">Back to Log In</Link></Button>
  </div></main>;
}
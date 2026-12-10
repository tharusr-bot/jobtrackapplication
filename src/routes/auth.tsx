import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Compass, Mail, LockKeyhole } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import '@lovable.dev/cloud-auth-js/styles.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/auth')({
  head: () => ({ meta: [
    { title: 'Log in or Sign Up – JobTrack' },
    { name: 'description', content: 'Sign in to your private JobTrack account or create an account.' },
    { property: 'og:title', content: 'Log in or Sign Up – JobTrack' },
    { property: 'og:description', content: 'Your personal job search account.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void navigate({ to: '/dashboard', replace: true });
    });
  }, [navigate]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setMessage('If an account exists for this email, a password reset link has been sent.');
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } } });
        if (error) throw error;
        if (data.session) await navigate({ to: '/dashboard', replace: true });
        else setMessage('Check your email to confirm your account, then log in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        await navigate({ to: '/dashboard', replace: true });
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); }
    finally { setBusy(false); }
  }
  async function social(provider: 'google' | 'lovable') {
    setError(''); setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: '/dashboard', replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : 'Sign in failed.'); }
    finally { setBusy(false); }
  }
  function switchMode(next: typeof mode) { setMode(next); setMessage(''); setError(''); }
  return <main className="flex min-h-svh items-center justify-center bg-background px-5 py-10">
    <div className="w-full max-w-sm">
      <div className="mb-8 flex items-center justify-center gap-3"><div className="grid size-11 place-items-center rounded-lg bg-primary text-primary-foreground"><Compass /></div><h1 className="text-3xl font-bold">JobTrack</h1></div>
      <h2 className="mb-6 text-center text-xl font-semibold">{mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Forgot password?' : 'Welcome back'}</h2>
      {mode !== 'forgot' && <div className="mb-6 grid grid-cols-2 gap-1 rounded-md bg-muted p-1"><Button variant={mode === 'login' ? 'secondary' : 'ghost'} onClick={() => switchMode('login')}>Log In</Button><Button variant={mode === 'signup' ? 'secondary' : 'ghost'} onClick={() => switchMode('signup')}>Sign Up</Button></div>}
      <form onSubmit={submit} className="space-y-4">
        {mode === 'signup' && <div className="space-y-2"><Label htmlFor="display-name">Your name</Label><Input id="display-name" autoComplete="name" maxLength={100} value={name} onChange={e => setName(e.target.value)} required /></div>}
        <div className="space-y-2"><Label htmlFor="email">Email</Label><div className="relative"><Mail className="absolute left-3 top-3 size-4 text-muted-foreground"/><Input className="pl-9" id="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></div></div>
        {mode !== 'forgot' && <div className="space-y-2"><Label htmlFor="password">Password</Label><div className="relative"><LockKeyhole className="absolute left-3 top-3 size-4 text-muted-foreground"/><Input className="pl-9" id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 8 : undefined} value={password} onChange={e => setPassword(e.target.value)} required /></div></div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="text-sm text-primary">{message}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create Account' : mode === 'forgot' ? 'Send Reset Link' : 'Log In'}</Button>
      </form>
      <Button variant="outline" className="mt-4 w-full" disabled={busy} asChild><Link to="/demo/dashboard">Explore Demo</Link></Button>
      <Button className="mt-2 w-full" variant="link" onClick={() => switchMode(mode === 'forgot' ? 'login' : 'forgot')}>{mode === 'forgot' ? 'Back to Log In' : 'Forgot Password?'}</Button>
      {mode !== 'forgot' && <div className="mt-4 space-y-3 border-t pt-5">
        <Button variant="outline" className="google-auth-button w-full gap-2.5" disabled={busy} onClick={() => social('google')}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google
        </Button>
        <Button className="lovable-auth-button w-full" disabled={busy} onClick={() => social('lovable')}>Continue with Lovable</Button>
      </div>}
    </div>
  </main>;
}
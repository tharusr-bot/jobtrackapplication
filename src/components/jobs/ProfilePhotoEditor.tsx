import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { accountOptions } from '@/lib/jobs';
import { prepareProfilePhoto } from '@/lib/profile-photo';
import { Button } from '@/components/ui/button';
import { UserAvatar } from './UserAvatar';

const bucket = () => supabase.storage.from('profile-photos');

export function ProfilePhotoEditor({ userId, name, path }: { userId: string; name: string; path: string }) {
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    let nextPath = '';
    try {
      const image = await prepareProfilePhoto(file);
      nextPath = `${userId}/${crypto.randomUUID()}.webp`;
      const { error: uploadError } = await bucket().upload(nextPath, image, { contentType: 'image/webp', upsert: false });
      if (uploadError) throw uploadError;
      const { error: profileError } = await supabase.from('profiles').update({ avatar_url: nextPath }).eq('id', userId);
      if (profileError) throw profileError;
      if (path) await bucket().remove([path]);
      await client.invalidateQueries({ queryKey: accountOptions.queryKey });
      toast.success(path ? 'Profile picture updated' : 'Profile picture added');
    } catch (error) {
      if (nextPath) await bucket().remove([nextPath]);
      toast.error(error instanceof Error ? error.message : 'Could not upload your picture.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  async function remove() {
    if (!path) return;
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ avatar_url: '' }).eq('id', userId);
    if (error) toast.error(error.message);
    else {
      await bucket().remove([path]);
      await client.invalidateQueries({ queryKey: accountOptions.queryKey });
      toast.success('Profile picture removed');
    }
    setBusy(false);
  }

  return (
    <div className="mb-8 flex flex-wrap items-center gap-5">
      <UserAvatar name={name} path={path} className="size-24 text-2xl" />
      <div>
        <h2 className="font-semibold">Profile picture</h2>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">JPG, PNG, or WebP. Resized to save space.</p>
        <div className="flex flex-wrap gap-2">
          <input ref={input} className="sr-only" type="file" aria-label="Choose profile picture" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={event => void upload(event.target.files?.[0])} />
          <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}><Camera />{path ? 'Change picture' : 'Upload picture'}</Button>
          {path && <Button type="button" variant="ghost" disabled={busy} onClick={() => void remove()}><Trash2 />Remove</Button>}
        </div>
      </div>
    </div>
  );
}

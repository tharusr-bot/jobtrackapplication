import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'JT';
  return parts.slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('');
}

export function UserAvatar({ name, path, className }: { name: string; path: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setUrl(null);
    if (!path) return () => { active = false; };
    void supabase.storage.from('profile-photos').createSignedUrl(path, 60 * 60).then(({ data, error }) => {
      if (active && !error) setUrl(data.signedUrl);
    });
    return () => { active = false; };
  }, [path]);
  return (
    <Avatar className={cn('border bg-accent', className)}>
      {url && <AvatarImage src={url} alt={`${name || 'Your'} profile picture`} className="object-cover" />}
      <AvatarFallback className="bg-accent font-bold text-primary">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

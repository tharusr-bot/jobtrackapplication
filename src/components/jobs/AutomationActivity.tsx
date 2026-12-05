import { format, parseISO } from 'date-fns';
import { Activity } from 'lucide-react';
import { Link } from '@tanstack/react-router';

export interface AutomationActivityItem {
  id: string;
  application_id: string | null;
  kind: string;
  message: string;
  created_at: string;
}

export function AutomationActivity({ items, empty = 'No automatic changes yet.' }: { items: AutomationActivityItem[]; empty?: string }) {
  if (!items.length) return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y">
      {items.map(item => (
        <li key={item.id} className="flex gap-3 py-3">
          <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Activity className="size-4" /></span>
          <div className="min-w-0 flex-1">
            {item.application_id ? <Link to="/applications/$id" params={{ id: item.application_id }} className="text-sm font-medium hover:underline">{item.message}</Link> : <p className="text-sm font-medium">{item.message}</p>}
            <p className="mt-0.5 text-xs text-muted-foreground">{format(parseISO(item.created_at), 'd MMM yyyy, HH:mm')}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

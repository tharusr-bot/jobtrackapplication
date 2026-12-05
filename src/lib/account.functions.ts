import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const loadAccount = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: profile, error } = await context.supabase.from('profiles').select('*').eq('id', context.userId).single();
    if (error) throw error;
    const applications = [];
    for (let start = 0; ; start += 1000) {
      const { data, error: readError } = await context.supabase.from('applications').select('data').eq('user_id', context.userId).order('id').range(start, start + 999);
      if (readError) throw readError;
      applications.push(...data.map(row => row.data));
      if (data.length < 1000) break;
    }
    const [{ data: activities, error: activityError }, { data: detections, error: detectionError }] = await Promise.all([
      context.supabase.from('automation_activities').select('*').eq('user_id', context.userId).order('created_at', { ascending: false }).limit(30),
      context.supabase.from('email_detections').select('*').eq('user_id', context.userId).eq('review_status', 'pending').order('created_at', { ascending: false }).limit(50),
    ]);
    if (activityError) throw activityError;
    if (detectionError) throw detectionError;
    return { profile, applications, activities, detections };
  });
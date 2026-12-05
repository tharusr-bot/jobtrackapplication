import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Json } from '@/integrations/supabase/types';
import { buildDetectedApplication, findMatchingApplications, mergeDetectedApplication, planDetection, type RecruitmentExtraction } from './automation';
import type { Application, Status } from './jobs';

const CONNECTOR_ID = 'google_mail';

export const syncGmailApplications = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getConnectionKeyForUser } = await import('./appUserConnections.server');
    const key = await getConnectionKeyForUser(context.userId, CONNECTOR_ID);
    if (!key) throw new Error('Connect Gmail before starting a sync.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    try {
      const { listRecentMessageIds, fetchMessages, messageHeader, messageText } = await import('./gmail.server');
      const ids = await listRecentMessageIds(key);
      const { data: processed, error: processedError } = ids.length
        ? await supabaseAdmin.from('email_detections').select('gmail_message_id').eq('user_id', context.userId).in('gmail_message_id', ids)
        : { data: [], error: null };
      if (processedError) throw processedError;
      const processedIds = new Set(processed.map(row => row.gmail_message_id));
      const pendingIds = ids.filter(id => !processedIds.has(id)).slice(0, 12);
      const messages = await fetchMessages(key, pendingIds);
      const applications: Application[] = [];
      for (let start = 0; ; start += 1000) {
        const { data, error } = await supabaseAdmin.from('applications').select('data').eq('user_id', context.userId).order('id').range(start, start + 999);
        if (error) throw error;
        applications.push(...data.map(row => row.data as unknown as Application));
        if (data.length < 1000) break;
      }
      const counts = { scanned: messages.length, created: 0, updated: 0, review: 0, ignored: 0 };
      for (const message of messages) {
        const subject = messageHeader(message, 'Subject');
        const sender = messageHeader(message, 'From');
        const dateHeader = messageHeader(message, 'Date');
        const { classifyRecruitmentEmail } = await import('./recruitment-ai.server');
        const extraction = await classifyRecruitmentEmail({ subject, sender, date: dateHeader, body: messageText(message), snippet: message.snippet ?? '' });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(extraction.applicationDate)) extraction.applicationDate = '';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(extraction.interviewDate)) extraction.interviewDate = '';
        if (extraction.jobUrl && !/^https?:\/\//i.test(extraction.jobUrl)) extraction.jobUrl = '';
        const threadId = message.threadId ?? '';
        const plan = planDetection(extraction, applications, threadId);
        const fallbackTime = message.internalDate ? new Date(Number(message.internalDate)) : new Date(dateHeader);
        const fallbackDate = Number.isNaN(fallbackTime.getTime()) ? new Date().toISOString().slice(0, 10) : fallbackTime.toISOString().slice(0, 10);
        const detection = {
          user_id: context.userId,
          gmail_message_id: message.id,
          gmail_thread_id: threadId,
          subject,
          sender,
          received_at: Number.isNaN(fallbackTime.getTime()) ? null : fallbackTime.toISOString(),
          company: extraction.company,
          job_title: extraction.jobTitle,
          location: extraction.location,
          job_url: extraction.jobUrl,
          detected_status: extraction.status,
          confidence: extraction.confidence,
          extraction: extraction as unknown as NonNullable<Json>,
        };
        if (plan.action === 'ignore') {
          counts.ignored++;
          const { error } = await supabaseAdmin.from('email_detections').insert({ ...detection, review_status: extraction.isRecruitment ? 'processed' : 'ignored' });
          if (error) throw error;
          continue;
        }
        if (plan.action === 'review') {
          counts.review++;
          const { error } = await supabaseAdmin.from('email_detections').insert({ ...detection, review_status: 'pending', application_id: plan.application?.id ?? null });
          if (error) throw error;
          continue;
        }
        let application: Application;
        if (plan.action === 'create') {
          application = buildDetectedApplication(extraction, message.id, threadId, fallbackDate);
          const { error } = await supabaseAdmin.from('applications').insert({ id: application.id, user_id: context.userId, data: application as unknown as NonNullable<Json> });
          if (error) throw error;
          applications.push(application);
          counts.created++;
        } else {
          application = mergeDetectedApplication(plan.application, extraction, message.id, threadId);
          const { error } = await supabaseAdmin.from('applications').update({ data: application as unknown as NonNullable<Json> }).eq('id', application.id).eq('user_id', context.userId);
          if (error) throw error;
          const index = applications.findIndex(item => item.id === application.id);
          if (index >= 0) applications[index] = application;
          counts.updated++;
        }
        const { error: detectionError } = await supabaseAdmin.from('email_detections').insert({ ...detection, review_status: plan.action === 'create' ? 'auto_created' : 'auto_updated', application_id: application.id });
        if (detectionError) throw detectionError;
        const previousStatus = plan.action === 'update' ? plan.application.status : null;
        const { error: activityError } = await supabaseAdmin.from('automation_activities').insert({
          user_id: context.userId,
          application_id: application.id,
          kind: plan.action === 'create' ? 'detected' : 'status_changed',
          message: plan.action === 'create' ? `Detected ${application.title} at ${application.company}` : `${application.company}: ${previousStatus} → ${application.status}`,
          metadata: { gmailMessageId: message.id, confidence: extraction.confidence },
        });
        if (activityError) throw activityError;
      }
      await supabaseAdmin.from('app_user_connections').update({ last_sync_at: new Date().toISOString(), reconnect_required: false }).eq('user_id', context.userId).eq('connector_id', CONNECTOR_ID);
      return counts;
    } catch (error) {
      const { GmailReconnectError } = await import('./gmail.server');
      if (error instanceof GmailReconnectError) {
        await supabaseAdmin.from('app_user_connections').update({ reconnect_required: true }).eq('user_id', context.userId).eq('connector_id', CONNECTOR_ID);
        throw new Error('Your Gmail access needs to be renewed. Reconnect and try again.');
      }
      throw error;
    }
  });

interface ReviewInput {
  id: string;
  company: string;
  title: string;
  status: Status;
  location: string;
  jobUrl: string;
  applicationDate: string;
  interviewDate: string;
}

export const confirmEmailDetection = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: ReviewInput) => input)
  .handler(async ({ data, context }) => {
    const { data: detection, error: detectionError } = await context.supabase.from('email_detections').select('*').eq('id', data.id).eq('user_id', context.userId).eq('review_status', 'pending').single();
    if (detectionError) throw detectionError;
    if (!data.company.trim() || !data.title.trim() || !data.status) throw new Error('Company, job title, and status are required.');
    const extraction: RecruitmentExtraction = {
      isRecruitment: true,
      company: data.company.trim(),
      jobTitle: data.title.trim(),
      applicationDate: data.applicationDate,
      location: data.location.trim(),
      jobUrl: data.jobUrl.trim(),
      status: data.status,
      interviewDate: data.interviewDate,
      confidence: 1,
      requiresReview: false,
      reason: 'Confirmed by the user',
    };
    const applications: Application[] = [];
    for (let start = 0; ; start += 1000) {
      const { data: rows, error } = await context.supabase.from('applications').select('data').eq('user_id', context.userId).order('id').range(start, start + 999);
      if (error) throw error;
      applications.push(...rows.map(row => row.data as unknown as Application));
      if (rows.length < 1000) break;
    }
    const selected = detection.application_id ? applications.find(app => app.id === detection.application_id) : undefined;
    const matches = selected ? [selected] : findMatchingApplications(extraction, applications, detection.gmail_thread_id);
    if (matches.length > 1) throw new Error('More than one application matches. Edit the company or title to be more specific.');
    const matched = matches[0];
    const application = matched
      ? mergeDetectedApplication(matched, extraction, detection.gmail_message_id, detection.gmail_thread_id)
      : buildDetectedApplication(extraction, detection.gmail_message_id, detection.gmail_thread_id, data.applicationDate || new Date().toISOString().slice(0, 10));
    if (matched) {
      const { error } = await context.supabase.from('applications').update({ data: application as unknown as NonNullable<Json> }).eq('id', matched.id).eq('user_id', context.userId);
      if (error) throw error;
    } else {
      const { error } = await context.supabase.from('applications').insert({ id: application.id, user_id: context.userId, data: application as unknown as NonNullable<Json> });
      if (error) throw error;
    }
    const { error: reviewError } = await context.supabase.from('email_detections').update({ review_status: 'accepted', application_id: application.id, company: application.company, job_title: application.title, detected_status: application.status, updated_at: new Date().toISOString() }).eq('id', detection.id).eq('user_id', context.userId);
    if (reviewError) throw reviewError;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error: activityError } = await supabaseAdmin.from('automation_activities').insert({ user_id: context.userId, application_id: application.id, kind: matched ? 'status_changed' : 'detected', message: matched ? `${application.company}: confirmed as ${application.status}` : `Reviewed and added ${application.title} at ${application.company}`, metadata: { gmailMessageId: detection.gmail_message_id, reviewed: true } });
    if (activityError) throw activityError;
    return { ok: true, applicationId: application.id };
  });

export const dismissEmailDetection = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('email_detections').update({ review_status: 'dismissed', updated_at: new Date().toISOString() }).eq('id', data.id).eq('user_id', context.userId).eq('review_status', 'pending');
    if (error) throw error;
    return { ok: true };
  });

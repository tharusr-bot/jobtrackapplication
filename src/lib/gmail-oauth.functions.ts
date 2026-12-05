import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { authorizeAppUserOAuth, disconnectAppUser, exchangeAppUserOAuthCode } from '@/integrations/lovable/appUserConnector';

const GATEWAY_BASE_URL = 'https://connector-gateway.lovable.dev';
const CONNECTOR_ID = 'google_mail';
const clientKey = () => process.env['GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY'];

export const startGmailConnect = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const clientAPIKey = clientKey();
    if (!clientAPIKey) throw new Error('Gmail connection is not configured for this app yet.');
    const request = getRequest();
    if (!request) throw new Error('Gmail connection must start from an app request.');
    const url = new URL(request.url);
    const sandboxHost = url.hostname === 'localhost' ? request.headers.get('x-forwarded-host') : null;
    const returnUrl = new URL('/api/oauth/google/return', sandboxHost ? `https://${sandboxHost}` : url.origin).toString();
    const { GMAIL_SCOPES } = await import('./gmail.server');
    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: CONNECTOR_ID,
      appUserId: context.userId,
      clientAPIKey,
      returnUrl,
      credentialsConfiguration: { scopes: GMAIL_SCOPES },
    });
    return { authorizationUrl };
  });

export const completeGmailConnect = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    if (!data.code) throw new Error('Google did not return a completion code.');
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(GATEWAY_BASE_URL, data.code);
    if (connectorId !== CONNECTOR_ID) throw new Error('Google connection returned the wrong service.');
    const { saveConnectionKeyForUser } = await import('./appUserConnections.server');
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    const { getGmailProfile } = await import('./gmail.server');
    const profile = await getGmailProfile(connectionAPIKey);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('app_user_connections').update({ email_address: profile.emailAddress ?? '', reconnect_required: false }).eq('user_id', context.userId).eq('connector_id', CONNECTOR_ID);
    if (error) throw error;
    return { ok: true, emailAddress: profile.emailAddress ?? '' };
  });

export const getGmailStatus = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: row, error } = await supabaseAdmin.from('app_user_connections').select('email_address, last_sync_at, reconnect_required').eq('user_id', context.userId).eq('connector_id', CONNECTOR_ID).maybeSingle();
    if (error) throw error;
    if (!row) return { configured: Boolean(clientKey()), connected: false, reconnectRequired: false, emailAddress: '', lastSyncAt: null as string | null };
    if (row.reconnect_required) return { configured: Boolean(clientKey()), connected: false, reconnectRequired: true, emailAddress: row.email_address, lastSyncAt: row.last_sync_at };
    try {
      const { getConnectionKeyForUser } = await import('./appUserConnections.server');
      const key = await getConnectionKeyForUser(context.userId, CONNECTOR_ID);
      if (!key) return { configured: Boolean(clientKey()), connected: false, reconnectRequired: false, emailAddress: '', lastSyncAt: row.last_sync_at };
      const { getGmailProfile } = await import('./gmail.server');
      const profile = await getGmailProfile(key);
      return { configured: true, connected: true, reconnectRequired: false, emailAddress: profile.emailAddress ?? row.email_address, lastSyncAt: row.last_sync_at };
    } catch (error) {
      const { GmailReconnectError } = await import('./gmail.server');
      if (!(error instanceof GmailReconnectError)) throw error;
      await supabaseAdmin.from('app_user_connections').update({ reconnect_required: true }).eq('user_id', context.userId).eq('connector_id', CONNECTOR_ID);
      return { configured: Boolean(clientKey()), connected: false, reconnectRequired: true, emailAddress: row.email_address, lastSyncAt: row.last_sync_at };
    }
  });

export const disconnectGmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getConnectionKeyForUser, deleteConnectionForUser } = await import('./appUserConnections.server');
    const key = await getConnectionKeyForUser(context.userId, CONNECTOR_ID);
    if (!key) return { ok: true };
    await disconnectAppUser({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey: key, connectorId: CONNECTOR_ID });
    await deleteConnectionForUser(context.userId, CONNECTOR_ID);
    return { ok: true };
  });

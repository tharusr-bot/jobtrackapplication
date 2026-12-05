import { appUserReconnectRequired, callAsAppUser } from '@/integrations/lovable/appUserConnector';

const GATEWAY_BASE_URL = 'https://connector-gateway.lovable.dev';
export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/gmail.readonly',
];

export class GmailReconnectError extends Error {}

async function request(connectionAPIKey: string, path: string, init?: RequestInit) {
  const response = await callAsAppUser({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey, connectorId: 'google_mail', path, ...(init ? { init } : {}), requiredScopes: GMAIL_SCOPES });
  if (await appUserReconnectRequired(response)) throw new GmailReconnectError('Gmail access needs to be renewed.');
  if (!response.ok) {
    const body = await response.text();
    console.error(`Gmail request failed [${response.status}]: ${body}`);
    throw new Error(`Gmail request failed [${response.status}]: ${body}`);
  }
  return response;
}

export async function getGmailProfile(connectionAPIKey: string) {
  const response = await request(connectionAPIKey, '/gmail/v1/users/me/profile');
  return await response.json() as { emailAddress?: string; historyId?: string };
}

export async function listRecentMessageIds(connectionAPIKey: string) {
  const query = new URLSearchParams({ maxResults: '50', q: 'newer_than:30d (application OR interview OR rejection OR offer OR assessment OR recruitment OR job)' });
  const response = await request(connectionAPIKey, `/gmail/v1/users/me/messages?${query}`);
  const body = await response.json() as { messages?: { id: string }[] };
  return body.messages?.map(message => message.id) ?? [];
}

interface GmailPayload {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPayload[];
}
export interface GmailMessage {
  id: string;
  threadId?: string;
  snippet?: string;
  internalDate?: string;
  payload?: GmailPayload;
}

function parseBatch(responseText: string, contentType: string) {
  if (!contentType.toLowerCase().startsWith('multipart/mixed')) throw new Error('Gmail batch response was not multipart.');
  const boundary = /boundary="?([^";]+)"?/i.exec(contentType)?.[1];
  if (!boundary) throw new Error('Gmail batch response had no boundary.');
  const messages: GmailMessage[] = [];
  const failures: string[] = [];
  for (const rawPart of responseText.split(`--${boundary}`)) {
    const part = rawPart.trim();
    if (!part || part === '--') continue;
    const status = /HTTP\/\d(?:\.\d)?\s+(\d{3})/i.exec(part)?.[1];
    if (!status) continue;
    const jsonStart = part.indexOf('{');
    const jsonEnd = part.lastIndexOf('}');
    if (jsonStart < 0 || jsonEnd < jsonStart) {
      failures.push(status);
      continue;
    }
    const body = JSON.parse(part.slice(jsonStart, jsonEnd + 1)) as GmailMessage & { error?: { message?: string } };
    if (status[0] !== '2') {
      failures.push(`${status}: ${body.error?.message ?? 'Unknown Gmail error'}`);
      continue;
    }
    messages.push(body);
  }
  if (failures.length) throw new Error(`Gmail message batch failed: ${failures.join('; ')}`);
  return messages;
}

export async function fetchMessages(connectionAPIKey: string, ids: string[]) {
  if (!ids.length) return [] as GmailMessage[];
  const boundary = `jobtrack-${crypto.randomUUID()}`;
  const parts = ids.map(id => [
    `--${boundary}`,
    'Content-Type: application/http',
    '',
    `GET /gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
    '',
    '',
  ].join('\r\n'));
  const body = `${parts.join('\r\n')}--${boundary}--\r\n`;
  const response = await request(connectionAPIKey, '/batch/gmail/v1', {
    method: 'POST',
    headers: { 'Content-Type': `multipart/mixed; boundary=${boundary}` },
    body,
  });
  return parseBatch(await response.text(), response.headers.get('content-type') ?? '');
}

export function messageHeader(message: GmailMessage, name: string) {
    const payload = message.payload as (GmailPayload & { headers?: { name?: string; value?: string }[] }) | undefined;
  return payload?.headers?.find(header => header.name?.toLowerCase() === name.toLowerCase())?.value ?? '';
}

function decodeBody(data = '') {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function bodyParts(payload: GmailPayload | undefined): string[] {
  if (!payload) return [];
  const own = payload.body?.data ? [decodeBody(payload.body.data)] : [];
  return [...own, ...(payload.parts ?? []).flatMap(bodyParts)];
}

export function messageText(message: GmailMessage) {
  const raw = bodyParts(message.payload).join('\n');
  return raw.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim().slice(0, 14000);
}

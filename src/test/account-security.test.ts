import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const url = process.env['SUPABASE_URL'];
const adminKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];
const publicKey = process.env['SUPABASE_PUBLISHABLE_KEY'];

describe.skipIf(!url || !adminKey || !publicKey)('Personal account privacy', () => {
  const users: string[] = [];
  let first: SupabaseClient<Database>;
  let second: SupabaseClient<Database>;
  let admin: SupabaseClient<Database>;
  let ownerId = '';
  let rowId: string;
  beforeAll(async () => {
    if (!url || !adminKey || !publicKey) throw new Error('Missing test configuration');
    const makeClient = (key: string) => createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: crypto.randomUUID() }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (h.get('Authorization') === `Bearer ${key}` && key.startsWith('sb_')) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
    admin = makeClient(adminKey); first = makeClient(publicKey); second = makeClient(publicKey);
    for (const client of [first, second]) {
      const email = `jobtrack-privacy-${crypto.randomUUID()}@example.com`;
      const password = crypto.randomUUID() + 'Aa9!';
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: 'Privacy test' } });
      if (created.error || !created.data.user) throw new Error('Could not create temporary test account');
      users.push(created.data.user.id);
      const login = await client.auth.signInWithPassword({ email, password });
      if (login.error) throw new Error('Test sign-in failed');
    }
    rowId = crypto.randomUUID();
    ownerId = users[0] ?? '';
    const saved = await first.from('applications').insert({ id: rowId, user_id: ownerId, data: { cvUrl: 'https://example.com/private-cv', coverLetterUrl: 'https://example.com/private-letter', interview: { preparation: 'Private notes' } } });
    if (saved.error) throw new Error('Test application save failed');
  }, 30000);
  afterAll(async () => { for (const id of users) await admin.auth.admin.deleteUser(id); });
  it('creates a profile for the account', async () => {
    const result = await first.from('profiles').select('id').eq('id', ownerId);
    expect(result.error).toBeNull(); expect(result.data).toHaveLength(1);
  });
  it('allows the owner to read private links and notes', async () => {
    const result = await first.from('applications').select('data').eq('id', rowId).single();
    expect(result.error).toBeNull(); expect(result.data?.data).toMatchObject({ cvUrl: 'https://example.com/private-cv' });
  });
  it('prevents another account from reading the application', async () => {
    const result = await second.from('applications').select('*').eq('id', rowId);
    expect(result.error).toBeNull(); expect(result.data).toEqual([]);
  });
  it('prevents another account from editing the application', async () => {
    const result = await second.from('applications').update({ data: { changed: true } }).eq('id', rowId).select();
    expect(result.data).toEqual([]);
    const original = await first.from('applications').select('data').eq('id', rowId).single();
    expect(original.data?.data).toMatchObject({ cvUrl: 'https://example.com/private-cv' });
  });
  it('prevents another account from deleting the application', async () => {
    const result = await second.from('applications').delete().eq('id', rowId).select();
    expect(result.data).toEqual([]);
    const original = await first.from('applications').select('id').eq('id', rowId);
    expect(original.data).toHaveLength(1);
  });
  it('prevents saving an application under another account', async () => {
    const result = await second.from('applications').insert({ id: crypto.randomUUID(), user_id: ownerId, data: {} });
    expect(result.error).not.toBeNull();
  });
});
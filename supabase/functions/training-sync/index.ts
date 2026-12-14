import { timingSafeEqual } from 'node:crypto';
import {
  decodeServiceKey, fetchKmoocCourses, selectKmoocCourses, fetchLifelongCourses, selectLifelongCourses, koreaDate
} from '../_shared/training-sources.mjs';

const providers = {
  kmooc: { key: 'KMOOC_SERVICE_KEY', fetch: fetchKmoocCourses, select: selectKmoocCourses },
  lifelong: { key: 'LIFELONG_SERVICE_KEY', fetch: fetchLifelongCourses, select: selectLifelongCourses }
};
type Provider = keyof typeof providers;
type Snapshot = { provider: Provider; checked_at: string; courses: unknown[] };

const json = (body: unknown, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'cache-control': cache
  }
});

function authorized(request: Request) {
  const secret = Deno.env.get('TRAINING_SYNC_TOKEN') || '';
  const header = request.headers.get('authorization') || '';
  if (!secret || !header.startsWith('Bearer ')) return false;
  const encoder = new TextEncoder();
  const received = encoder.encode(header.slice(7));
  const expected = encoder.encode(secret);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

function catalog(query: string, options: RequestInit = {}) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('database configuration');
  return fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/training_catalog?' + query, {
    ...options,
    signal: AbortSignal.timeout(12000),
    headers: { apikey: key, Authorization: 'Bearer ' + key, ...options.headers }
  });
}

Deno.serve(async (request) => {
  if (request.method === 'GET') {
    try {
      // The national feed has no live enrollment status. Its rows are private review candidates.
      const result = await catalog('select=provider,checked_at,courses&provider=eq.kmooc');
      if (!result.ok) return json({ error: 'catalog_unavailable' }, 503);
      const snapshots: Snapshot[] = await result.json();
      return json(snapshots.map((row) => ({
        provider: row.provider, source: 'api', courses: row.courses,
        checkedAt: koreaDate.format(new Date(row.checked_at))
      })), 200, 'public, max-age=300');
    } catch {
      return json({ error: 'catalog_unavailable' }, 503);
    }
  }
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!authorized(request)) return json({ error: 'unauthorized' }, 401);

  const provider = new URL(request.url).searchParams.get('provider') || '';
  if (provider !== 'kmooc' && provider !== 'lifelong') return json({ error: 'invalid_provider' }, 400);
  const source = providers[provider];
  const key = Deno.env.get(source.key)?.trim();
  if (!key) return json({ error: 'missing_provider_key', provider }, 503);
  const deadline = AbortSignal.timeout(110000);
  const boundedFetch: typeof fetch = (input, init) => fetch(input, {
    ...init, signal: init?.signal ? AbortSignal.any([deadline, init.signal]) : deadline
  });
  try {
    const rows = await source.fetch(decodeServiceKey(key), boundedFetch);
    const now = new Date();
    const courses = source.select(rows, now);
    const result = await catalog('on_conflict=provider', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ provider, checked_at: now.toISOString(), courses })
    });
    if (!result.ok) return json({ error: 'catalog_write_failed', provider }, 502);
    return json({ provider, courses: courses.length });
  } catch {
    // Never include provider URLs, request headers, or raw errors containing service keys.
    return json({ error: 'upstream_unavailable', provider }, 502);
  }
});

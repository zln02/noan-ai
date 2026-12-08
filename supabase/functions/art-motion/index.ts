const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const BUCKET = 'art-results';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
});

const sha256 = async (value: string) => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((n) => n.toString(16).padStart(2, '0')).join('');
};

// Readable text of an error value from another service. Luma (and FastAPI-style APIs) may send `detail` as an object or a list of
// { loc, msg } objects; String() of those is "[object Object]", which is what students saw.
const errText = (v: unknown, depth = 0): string => {
  if (v == null || depth > 3) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.map((x) => errText(x, depth + 1)).filter(Boolean).join(' / ');
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    const own = errText(o.message ?? o.msg ?? o.detail ?? o.error ?? o.reason ?? o.failure_reason, depth + 1);
    if (own) return own;
    try { return JSON.stringify(v).slice(0, 300); } catch { return ''; }
  }
  return '';
};

// An error that carries the HTTP status the student's page should receive.
// `retry` tells the page it may try again on its own after a short wait.
class HttpError extends Error {
  constructor(message: string, public status = 500, public retry = false) {
    super(message);
  }
}

const luma = async (path: string, init?: RequestInit) => {
  const key = Deno.env.get('LUMA_AGENTS_API_KEY');
  if (!key) throw new Error('LUMA_AGENTS_API_KEY가 설정되지 않았습니다.');
  const res = await fetch(`https://agents.lumalabs.ai/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  const reason = errText(data.detail ?? data.message ?? data.error);
  if (res.status === 402 || /billing|credit|balance/i.test(reason)) {
    console.error('Luma billing', res.status, reason.slice(0, 200));
    throw new HttpError('오늘은 AI 만들기를 잠깐 쉬어요. 선생님께 알려 주세요.', 503);
  }
  if (res.status === 429) {
    throw new HttpError('지금 만드는 사람이 많아요. 잠시 뒤 자동으로 다시 할게요.', 429, true);
  }
  if (!res.ok) {
    console.error('Luma error', res.status, JSON.stringify(data).slice(0, 800));
    throw new Error(`AI 서버가 요청을 받지 않았습니다 (${res.status}${reason ? `: ${reason.slice(0, 200)}` : ''})`);
  }
  return data;
};

// Prompt polishing goes through the 모두의 실험실 gateway (OpenAI-compatible
// chat completions). Configure MODU_API_KEY (required), MODU_BASE_URL and
// MODU_MODEL / MODU_FALLBACK_MODEL as function secrets. If every attempt
// fails, the student's own words are used so generation never stops here.
const MODU_DEFAULT_BASE_URL = 'https://gateway.aitestbed.kr/v1';
const MODU_TIMEOUT_MS = 10000;
const MODU_PROBE_MS = 4000;
const MODU_PROBE_TTL_MS = 10 * 60_000;
let moduProbe: { ok: boolean; at: number } | null = null;

// Quick check that this server can reach the gateway at all, remembered for a
// few minutes, so a blocked or down gateway costs students seconds, not minutes.
const moduReachable = async (): Promise<boolean> => {
  const key = Deno.env.get('MODU_API_KEY');
  if (!key) return false;
  if (moduProbe && Date.now() - moduProbe.at < MODU_PROBE_TTL_MS) return moduProbe.ok;
  const baseUrl = (Deno.env.get('MODU_BASE_URL') || MODU_DEFAULT_BASE_URL).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODU_PROBE_MS);
  let ok = false;
  try {
    const res = await fetch(`${baseUrl}/models`, { headers: { Authorization: `Bearer ${key}` }, signal: controller.signal });
    await res.body?.cancel();
    ok = res.status < 500;
    if (!ok) console.error('Modu gateway probe', res.status);
  } catch (error) {
    console.error('Modu gateway unreachable', Deno.env.get('SB_REGION') || '?', error instanceof Error ? error.message : error);
  } finally {
    clearTimeout(timer);
  }
  moduProbe = { ok, at: Date.now() };
  return ok;
};

const chatOnce = async (baseUrl: string, key: string, model: string, instruction: string): Promise<string> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODU_TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        max_tokens: 300,
        temperature: 0.4,
        messages: [{ role: 'user', content: instruction }],
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`모두의 실험실 ${model} ${res.status}: ${errText(data.error ?? data.message ?? data.detail)}`);
    const content = data.choices?.[0]?.message?.content;
    const text = (Array.isArray(content)
      ? content.map((part: { text?: string }) => part?.text || '').join('')
      : String(content || '')).trim();
    if (!text) throw new Error(`모두의 실험실 ${model}: 빈 응답`);
    return text;
  } finally {
    clearTimeout(timer);
  }
};

// Used when no language model is reachable: wraps the student's own words in a
// fixed English frame the image/video models follow more reliably than bare Korean.
const framePrompt = (prompt: string, kind: 'image' | 'video') => kind === 'image'
  ? `Edit this student artwork. Change only what the request asks; keep the original drawing style, brush strokes, colors, background and composition. Do not add people, text or objects that were not asked for. Request (Korean): ${prompt}`
  : `Animate this drawing into a gentle 5-second clip. Keep the original art style, brush strokes, colors and composition; the camera stays mostly still. Do not add people, text or new objects. Motion (Korean): ${prompt}`;

const polishPrompt = async (prompt: string, kind: 'image' | 'video') => {
  const key = Deno.env.get('MODU_API_KEY');
  if (!key || !(await moduReachable())) return framePrompt(prompt, kind);
  const baseUrl = Deno.env.get('MODU_BASE_URL') || MODU_DEFAULT_BASE_URL;
  const models = [
    Deno.env.get('MODU_MODEL') || 'claude-haiku',
    Deno.env.get('MODU_FALLBACK_MODEL') || 'gemini-3.5-flash',
  ].filter((m, i, all) => m && all.indexOf(m) === i);
  const purpose = kind === 'image'
    ? '학생 작품의 화풍과 배경을 보존하면서 요청한 대상만 정확히 바꾸는 이미지 편집'
    : '완성된 그림의 화풍과 구도를 보존하면서 대상이 자연스럽게 살아 움직이는 5초 영상';
  const instruction = [
    '다음 학생의 한국어 요청을 생성형 AI용 프롬프트 한 문단으로 다듬어라.',
    `용도: ${purpose}`,
    '학생이 말하지 않은 인물, 글자, 사물은 추가하지 마라.',
    '원래 작품의 붓 자국, 색감, 구도는 유지하라고 명시하라.',
    '설명이나 제목 없이 다듬은 한국어 프롬프트만 300자 이내로 출력하라.',
    `학생 요청: ${prompt}`,
  ].join('\n');
  for (const model of models) {
    try {
      const text = await chatOnce(baseUrl, key, model, instruction);
      return text.slice(0, 600);
    } catch (error) {
      console.error('Prompt polish fallback', error instanceof Error ? error.message : error);
      // A timeout means the gateway itself is slow or unreachable; another model will not help.
      if (error instanceof Error && error.name === 'AbortError') {
        moduProbe = { ok: false, at: Date.now() };
        break;
      }
    }
  }
  return framePrompt(prompt, kind);
};

const serverKey = () => {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  return keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
};

const db = async (path: string, init?: RequestInit) => {
  const url = Deno.env.get('SUPABASE_URL');
  const key = serverKey();
  if (!url || !key) throw new Error('Supabase 서버 키가 없습니다.');
  const res = await fetch(`${url}/rest/v1${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(errText(data.message ?? data) || `DB 오류 ${res.status}`);
  return data;
};

const storage = async (path: string, init: RequestInit) => {
  const key = serverKey();
  return fetch(`${Deno.env.get('SUPABASE_URL')}/storage/v1${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, ...(init.headers || {}) },
  });
};

const kstStamp = (iso: string) => {
  const d = new Date(Date.parse(iso) + 9 * 3600_000).toISOString();
  return { day: d.slice(0, 10), time: d.slice(11, 16).replace(':', '') };
};

const labelSlug = (label: string) => {
  const n = label.match(/\d+/)?.[0];
  if (/번$/.test(label) && n) return `no-${n.padStart(2, '0')}`;
  if (/공용/.test(label)) return 'shared';
  if (/학생/.test(label) && n) return `student-${n.padStart(2, '0')}`;
  if (/선생님/.test(label)) return 'teacher';
  return 'unknown';
};

type Job = { id: string; kind: string; provider_id: string; created_at: string };

// Copies a finished Luma result into Supabase Storage so it outlives Luma's 1-hour link.
const archive = async (job: Job, label: string, sourceUrl: string) => {
  const res = await fetch(sourceUrl);
  if (!res.ok) throw new Error(`결과 파일 다운로드 실패 ${res.status}`);
  const type = res.headers.get('content-type') || (job.kind === 'video' ? 'video/mp4' : 'image/jpeg');
  const ext = type.includes('mp4') ? 'mp4' : type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
  const { day, time } = kstStamp(job.created_at);
  const path = `${day}/${labelSlug(label)}_${job.kind}_${time}_${job.provider_id.slice(0, 8)}.${ext}`;
  const up = await storage(`/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': type, 'x-upsert': 'true' },
    body: await res.arrayBuffer(),
  });
  if (!up.ok) throw new Error(`저장소 업로드 실패 ${up.status} ${await up.text()}`);
  await db(`/art_jobs?id=eq.${job.id}`, { method: 'PATCH', body: JSON.stringify({ storage_path: path }) });
  return path;
};

const MEDIA_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const b64ToBytes = (b64: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

const putObject = async (path: string, bytes: Uint8Array<ArrayBuffer>, type: string) => {
  const up = await storage(`/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': type, 'x-upsert': 'true' },
    body: bytes,
  });
  if (!up.ok) throw new Error(`저장소 업로드 실패 ${up.status} ${await up.text()}`);
};

// Edits the student's picture through the 모두의 실험실 gateway (OpenAI-compatible
// /images/edits). Returns null when the gateway is not configured or refuses,
// so the caller can fall back to Luma.
const moduImageEdit = async (b64: string, mediaType: string, prompt: string): Promise<{ bytes: Uint8Array<ArrayBuffer>; type: string } | null> => {
  const key = Deno.env.get('MODU_API_KEY');
  if (!key || !(await moduReachable())) return null;
  const baseUrl = (Deno.env.get('MODU_BASE_URL') || MODU_DEFAULT_BASE_URL).replace(/\/+$/, '');
  const model = Deno.env.get('MODU_IMAGE_MODEL') || 'gpt-image-2';
  const form = new FormData();
  form.append('model', model);
  form.append('prompt', prompt);
  form.append('n', '1');
  form.append('image', new Blob([b64ToBytes(b64)], { type: mediaType }), `drawing.${MEDIA_EXT[mediaType] || 'png'}`);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 100_000);
  try {
    const res = await fetch(`${baseUrl}/images/edits`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('Modu image edit', model, res.status, errText(data.error ?? data.message ?? data.detail).slice(0, 300));
      return null;
    }
    const item = data.data?.[0] || {};
    if (item.b64_json) return { bytes: b64ToBytes(item.b64_json), type: 'image/png' };
    if (typeof item.url === 'string' && item.url.startsWith('https://')) {
      const img = await fetch(item.url);
      if (!img.ok) throw new Error(`이미지 다운로드 실패 ${img.status}`);
      return { bytes: new Uint8Array(await img.arrayBuffer()), type: img.headers.get('content-type') || 'image/png' };
    }
    console.error('Modu image edit: no image in response', Object.keys(data));
    return null;
  } catch (error) {
    console.error('Modu image edit failed', error instanceof Error ? error.message : error);
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const signPaths = async (paths: string[], expiresIn = 3600) => {
  if (!paths.length) return new Map<string, string>();
  const res = await storage(`/object/sign/${BUCKET}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn, paths }),
  });
  const data = await res.json().catch(() => []);
  const base = `${Deno.env.get('SUPABASE_URL')}/storage/v1`;
  return new Map<string, string>((Array.isArray(data) ? data : [])
    .filter((row: { signedURL?: string }) => row.signedURL)
    .map((row: { path: string; signedURL: string }) => [row.path, `${base}${row.signedURL}`]));
};

const findPrompt = (o: unknown, depth = 0): string | null => {
  if (!o || typeof o !== 'object' || depth > 4) return null;
  const rec = o as Record<string, unknown>;
  if (typeof rec.prompt === 'string' && rec.prompt) return rec.prompt;
  for (const v of Object.values(rec)) {
    const p = findPrompt(v, depth + 1);
    if (p) return p;
  }
  return null;
};

const lumaResult = (g: Record<string, any>) => ({
  state: String(g.state || g.status || 'processing'),
  url: String(g.output?.[0]?.url || g.assets?.video || g.assets?.image || ''),
  prompt: findPrompt(g),
});

// Admin-only: recover results whose Luma links expired, by asking Luma for a fresh link and archiving.
const adminArchive = async (req: Request, body: Record<string, unknown>) => {
  const token = req.headers.get('x-admin-token') || '';
  const ok = token && (await db(`/art_admin_tokens?token_hash=eq.${await sha256(token)}&select=label&limit=1`))[0];
  if (!ok) return json({ message: '권한이 없습니다.' }, 403);
  const limit = Math.min(Math.max(Number(body.limit) || 5, 1), 10);
  if (body.mode === 'prompts') {
    const missing: { id: string; provider_id: string }[] = await db(`/art_jobs?polished_prompt=is.null&provider_id=not.is.null&select=id,provider_id&limit=30`);
    let filled = 0;
    let sampleKeys: string[] = [];
    for (const job of missing) {
      const raw = await luma(`/generations/${job.provider_id}`).catch(() => null);
      if (!raw) continue;
      if (!sampleKeys.length) sampleKeys = Object.keys(raw);
      const prompt = findPrompt(raw);
      if (prompt) { await db(`/art_jobs?id=eq.${job.id}`, { method: 'PATCH', body: JSON.stringify({ polished_prompt: prompt }) }); filled++; }
    }
    return json({ checked: missing.length, filled, sampleKeys });
  }
  const jobs: (Job & { client_id: string; state: string })[] = await db(`/art_jobs?storage_path=is.null&provider_id=not.is.null&select=id,client_id,kind,provider_id,state,created_at&order=created_at.asc&limit=${limit}`);
  const codes: { id: string; label: string }[] = await db('/art_access_codes?select=id,label');
  const labelOf = new Map(codes.map((c) => [String(c.id), c.label]));
  const results = [];
  for (const job of jobs) {
    const label = labelOf.get(job.client_id.split(':')[0]) || 'unknown';
    try {
      const g = lumaResult(await luma(`/generations/${job.provider_id}`));
      if (g.state !== 'completed' || !g.url) {
        if (g.state === 'failed') await db(`/art_jobs?id=eq.${job.id}`, { method: 'PATCH', body: JSON.stringify({ state: 'failed', storage_path: 'unavailable:failed' }) });
        results.push({ label, kind: job.kind, created_at: job.created_at, status: g.state });
        continue;
      }
      const path = await archive(job, label, g.url);
      await db(`/art_jobs?id=eq.${job.id}`, { method: 'PATCH', body: JSON.stringify({ state: 'completed', polished_prompt: g.prompt }) });
      results.push({ label, kind: job.kind, created_at: job.created_at, status: 'archived', path, prompt: g.prompt });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await db(`/art_jobs?id=eq.${job.id}`, { method: 'PATCH', body: JSON.stringify({ storage_path: `unavailable:${message.slice(0, 120)}` }) }).catch(console.error);
      results.push({ label, kind: job.kind, created_at: job.created_at, status: 'error', message });
    }
  }
  const remaining: unknown[] = await db('/art_jobs?storage_path=is.null&provider_id=not.is.null&select=id');
  return json({ processed: results.length, remaining: remaining.length, results });
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return json({ message: 'POST만 사용할 수 있습니다.' }, 405);
  try {
    const body = await req.json();
    const action = String(body.action || '');
    if (action === 'archive') return await adminArchive(req, body);

    const clientId = String(body.clientId || '').slice(0, 80);
    const classCode = String(body.classCode || '').trim().slice(0, 20);
    const accessCode = String(body.accessCode || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 20);
    if (!clientId || !classCode || !accessCode) return json({ message: '수업 코드와 참가 코드가 필요합니다.' }, 400);

    const sessions = await db(`/art_sessions?code=eq.${encodeURIComponent(classCode)}&active=eq.true&select=id,max_images,max_videos,expires_at&limit=1`);
    const session = sessions[0];
    if (!session || (session.expires_at && Date.parse(session.expires_at) < Date.now())) return json({ message: '수업 코드가 없거나 사용 시간이 끝났습니다.' }, 403);
    const accessHash = await sha256(accessCode);
    const accesses = await db(`/art_access_codes?session_id=eq.${session.id}&code_hash=eq.${accessHash}&active=eq.true&select=id,label,unlimited,shared&limit=1`);
    const access = accesses[0];
    if (!access) return json({ message: '참가 코드를 다시 확인해 주세요.' }, 403);
    // A shared class code counts usage per device per day, so one code can serve a whole class.
    const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
    const quotaClientId = access.shared ? `${access.id}:${clientId}:${today}` : String(access.id);
    const no = Number(body.studentNo);
    const studentNo = Number.isInteger(no) && no >= 1 && no <= 99 ? no : null;
    const workLabel = access.shared ? (studentNo ? `${studentNo}번` : '학생 공용') : access.label;

    if (action === 'gallery') {
      if (!access.unlimited) return json({ message: '선생님 코드로만 볼 수 있습니다.' }, 403);
      const jobs = await db(`/art_jobs?session_id=eq.${session.id}&storage_path=not.is.null&storage_path=not.like.unavailable*&select=id,client_id,student_no,kind,created_at,prompt,polished_prompt,storage_path&order=created_at.desc&limit=300`);
      const codes: { id: string; label: string }[] = await db(`/art_access_codes?session_id=eq.${session.id}&select=id,label`);
      const labelOf = new Map(codes.map((c) => [String(c.id), c.label]));
      const signed = await signPaths(jobs.map((j: { storage_path: string }) => j.storage_path));
      return json({ items: jobs.map((j: Record<string, string>) => ({
        label: j.student_no ? `${j.student_no}번` : (labelOf.get(String(j.client_id).split(':')[0]) || '알 수 없음'),
        kind: j.kind,
        createdAt: j.created_at,
        prompt: j.prompt || null,
        polishedPrompt: j.polished_prompt || null,
        url: signed.get(j.storage_path) || '',
      })) });
    }

    if (action === 'polish') {
      const prompt = String(body.prompt || '').trim().slice(0, 600);
      const kind = body.kind === 'video' ? 'video' : 'image';
      if (prompt.length < 4) return json({ message: '바꾸고 싶은 내용을 문장으로 써 주세요.' }, 400);
      return json({ prompt: await polishPrompt(prompt, kind), unlimited: !!access.unlimited });
    }

    if (action === 'status') {
      const generationId = String(body.generationId || '');
      const jobs = await db(`/art_jobs?provider_id=eq.${encodeURIComponent(generationId)}&session_id=eq.${session.id}&client_id=eq.${encodeURIComponent(quotaClientId)}&select=id,kind,provider_id,created_at,storage_path,state&limit=1`);
      if (!jobs[0]) return json({ message: '이 기기에서 만든 작업이 아닙니다.' }, 403);
      const usage = await db(`/art_usage?session_id=eq.${session.id}&client_id=eq.${encodeURIComponent(quotaClientId)}&select=images_used,videos_used&limit=1`);
      const remaining = {
        unlimited: !!access.unlimited,
        remainingImages: access.unlimited ? null : Math.max(0, session.max_images - (usage[0]?.images_used || 0)),
        remainingVideos: access.unlimited ? null : Math.max(0, session.max_videos - (usage[0]?.videos_used || 0)),
      };
      const stored = jobs[0].storage_path && !String(jobs[0].storage_path).startsWith('unavailable');
      if (stored && jobs[0].state === 'completed') {
        const signed = await signPaths([jobs[0].storage_path]);
        return json({ state: 'completed', url: signed.get(jobs[0].storage_path) || '', message: '', ...remaining });
      }
      const raw = await luma(`/generations/${generationId}`);
      const result = lumaResult(raw);
      const { state, url } = result;
      if (state === 'completed' || state === 'failed') {
        if (state === 'completed' && url && !jobs[0].storage_path) {
          await archive(jobs[0], workLabel, url).catch((error) => console.error('archive failed', error));
        }
        await db(`/art_jobs?id=eq.${jobs[0].id}`, { method: 'PATCH', body: JSON.stringify({ state, result_url: url || null }) });
      }
      return json({ state, url, message: errText(raw.failure_reason ?? raw.error), ...remaining });
    }

    const kind = action === 'edit' ? 'image' : action === 'video' ? 'video' : '';
    if (!kind) return json({ message: '알 수 없는 요청입니다.' }, 400);
    const prompt = String(body.prompt || '').trim().slice(0, 600);
    if (prompt.length < 4) return json({ message: '바꾸고 싶은 내용을 문장으로 써 주세요.' }, 400);
    const reserve = async () => {
      if (access.unlimited) return false;
      const reserved = await db('/rpc/reserve_art_quota', { method: 'POST', body: JSON.stringify({ p_session_id: session.id, p_client_id: quotaClientId, p_kind: kind }) });
      if (!reserved?.allowed) throw new HttpError(access.shared ? '오늘 이 기기에서 쓸 수 있는 횟수를 모두 썼습니다.' : kind === 'image' ? '이 참가 코드의 그림 변환 횟수를 모두 썼습니다.' : '이 참가 코드의 영상 생성 횟수를 모두 썼습니다.', 429);
      return true;
    };
    const release = () => db('/rpc/release_art_quota', { method: 'POST', body: JSON.stringify({ p_session_id: session.id, p_client_id: quotaClientId, p_kind: kind }) }).catch(console.error);
    const readImage = () => {
      const image = body.image || {};
      if (!MEDIA_EXT[image.mediaType] || !image.data || image.data.length > 5_600_000) throw new HttpError('4MB 이하 JPG·PNG·WEBP만 사용할 수 있습니다.', 400);
      return image as { data: string; mediaType: string };
    };
    let requestBody: Record<string, unknown>;
    let polished: string;
    if (kind === 'image') {
      const image = readImage();
      polished = await polishPrompt(prompt, 'image');
      const reservedForModu = await reserve();
      const edited = await moduImageEdit(image.data, image.mediaType, polished);
      if (edited) {
        try {
          const id = crypto.randomUUID();
          const createdAt = new Date().toISOString();
          const { day, time } = kstStamp(createdAt);
          const path = `${day}/${labelSlug(workLabel)}_image_${time}_${id.slice(0, 8)}.${MEDIA_EXT[edited.type] || 'png'}`;
          await putObject(path, edited.bytes, edited.type);
          await db('/art_jobs', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ session_id: session.id, client_id: quotaClientId, kind, provider_id: id, state: 'completed', prompt, polished_prompt: polished, student_no: studentNo, storage_path: path }) });
          const signed = await signPaths([path]);
          return json({ generationId: id, state: 'completed', url: signed.get(path) || '' }, 201);
        } catch (error) {
          if (reservedForModu) await release();
          throw error;
        }
      }
      if (reservedForModu) await release();
      requestBody = { model: 'uni-1', type: 'image_edit', prompt: polished, source: { data: image.data, media_type: image.mediaType }, output_format: 'jpeg', user_id: quotaClientId };
    } else {
      const imageGenerationId = String(body.imageGenerationId || '');
      let startUrl = '';
      if (imageGenerationId) {
        if (!/^[0-9a-f-]{36}$/i.test(imageGenerationId)) return json({ message: '바뀐 그림을 다시 만들어 주세요.' }, 400);
        const imageJobs = await db(`/art_jobs?provider_id=eq.${encodeURIComponent(imageGenerationId)}&session_id=eq.${session.id}&client_id=eq.${encodeURIComponent(quotaClientId)}&kind=eq.image&state=eq.completed&select=result_url,storage_path&limit=1`);
        const path = String(imageJobs[0]?.storage_path || '');
        if (path && !path.startsWith('unavailable')) startUrl = (await signPaths([path])).get(path) || '';
        if (!startUrl) startUrl = String(imageJobs[0]?.result_url || '');
        if (!startUrl.startsWith('https://')) return json({ message: '바뀐 그림이 아직 준비되지 않았습니다. 잠시 뒤 다시 해 주세요.' }, 409);
      } else {
        // No edited picture: animate the student's original drawing.
        const image = readImage();
        const createdAt = new Date().toISOString();
        const path = `sources/${kstStamp(createdAt).day}/${crypto.randomUUID()}.${MEDIA_EXT[image.mediaType]}`;
        await putObject(path, b64ToBytes(image.data), image.mediaType);
        startUrl = (await signPaths([path])).get(path) || '';
        if (!startUrl) throw new Error('원본 그림을 준비하지 못했습니다.');
      }
      polished = await polishPrompt(prompt, 'video');
      requestBody = { model: 'ray-3.2', type: 'video', prompt: polished, video: { resolution: '540p', duration: '5s', start_frame: { url: startUrl } }, user_id: quotaClientId };
    }
    const quotaReserved = await reserve();
    let generation;
    try {
      generation = await luma('/generations', { method: 'POST', body: JSON.stringify(requestBody) });
    } catch (error) {
      if (quotaReserved) await release();
      throw error;
    }
    await db('/art_jobs', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ session_id: session.id, client_id: quotaClientId, kind, provider_id: generation.id, state: generation.state || 'queued', prompt, polished_prompt: polished, student_no: studentNo }) });
    return json({ generationId: generation.id, state: generation.state || 'queued' }, 201);
  } catch (error) {
    if (error instanceof HttpError) {
      if (error.status >= 500) console.error(error.message);
      return json({ message: error.message, retry: error.retry }, error.status);
    }
    console.error(error);
    return json({ message: error instanceof Error ? error.message : '서버 오류가 발생했습니다.' }, 500);
  }
});

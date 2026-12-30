// Community reports for Jachai (Vercel function + private Vercel Blob storage).
//
//   GET  /api/reports?ids=<hash,hash>   -> { results: { [hash]: Counts } }
//   POST /api/reports { ids: [hash], verdict: 'scam' | 'legit', reason }
//
// The app never sends raw phone numbers or e-mails — only SHA-256 hashes of them.
// No IP addresses or free-text notes are stored. Counts are updated with ETag
// conditional writes so concurrent reports are not lost.

import { BlobPreconditionFailedError, get, put } from '@vercel/blob';

interface Req {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}
interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
  end(): void;
}

const REASONS = ['asked_fee', 'no_job', 'fake_company', 'harassment', 'got_paid', 'real_job'] as const;
type Reason = (typeof REASONS)[number];

interface Counts {
  scam: number;
  legit: number;
  reasons: Partial<Record<Reason, number>>;
  updated: string | null;
}

const empty = (): Counts => ({ scam: 0, legit: 0, reasons: {}, updated: null });
const HASH = /^[a-f0-9]{32}$/;
const path = (h: string) => `counts/${h}.json`;

// The Blob CDN serves compressed files with a weak ETag (W/"…"), but conditional writes
// (ifMatch) only accept the strong form. Same hash, so strip the prefix.
const strongEtag = (e: string | undefined) => (e ? e.replace(/^W\//, '') : e);

async function read(h: string): Promise<{ counts: Counts; etag?: string }> {
  const res = await get(path(h), { access: 'private', useCache: false });
  if (!res) return { counts: empty() };
  const text = await new Response(res.stream).text();
  try {
    return { counts: { ...empty(), ...(JSON.parse(text) as Counts) }, etag: strongEtag(res.blob.etag) };
  } catch {
    return { counts: empty(), etag: strongEtag(res.blob.etag) };
  }
}

async function bump(h: string, verdict: 'scam' | 'legit', reason: Reason | null): Promise<Counts> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { counts, etag } = await read(h);
    counts[verdict] += 1;
    if (reason) counts.reasons[reason] = (counts.reasons[reason] ?? 0) + 1;
    counts.updated = new Date().toISOString().slice(0, 10);
    try {
      await put(path(h), JSON.stringify(counts), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      });
      return counts;
    } catch (e) {
      const conflict = e instanceof BlobPreconditionFailedError || /exist|precondition/i.test(String((e as Error)?.message));
      if (!conflict) throw e;
    }
  }
  throw new Error('too much contention');
}

// Best-effort abuse limits (per function instance).
const perIp = new Map<string, { n: number; reset: number; seen: Set<string> }>();
function allow(ip: string, ids: string[]): boolean {
  const now = Date.now();
  let e = perIp.get(ip);
  if (!e || e.reset < now) {
    e = { n: 0, reset: now + 3600_000, seen: new Set() };
    perIp.set(ip, e);
  }
  if (e.n >= 8 || ids.every((i) => e!.seen.has(i))) return false;
  e.n += 1;
  ids.forEach((i) => e!.seen.add(i));
  return true;
}

function header(req: Req, name: string): string {
  const v = req.headers[name];
  return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
}

const ORIGINS = new Set(['https://localhost', 'capacitor://localhost', 'http://localhost', 'http://localhost:5173', 'http://localhost:4173', 'http://localhost:4175']);
function cors(req: Req, res: Res): boolean {
  const origin = header(req, 'origin');
  if (!origin) return true;
  let ok = ORIGINS.has(origin);
  try {
    const u = new URL(origin);
    if (u.host === header(req, 'host') || (u.hostname.startsWith('jachai') && u.hostname.endsWith('.vercel.app'))) ok = true;
  } catch {
    ok = false;
  }
  if (ok) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'content-type');
  }
  return ok;
}

export default async function handler(req: Req, res: Res): Promise<void> {
  const allowed = cors(req, res);
  if (req.method === 'OPTIONS') return void res.status(allowed ? 204 : 403).end();
  if (!allowed) return void res.status(403).json({ error: 'origin not allowed' });
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return void res.status(503).json({ error: 'reports storage is not configured', enabled: false });
  }

  try {
    if (req.method === 'GET') {
      const raw = req.query?.ids;
      const ids = String(Array.isArray(raw) ? raw[0] : (raw ?? ''))
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => HASH.test(s))
        .slice(0, 8);
      const results: Record<string, Counts> = {};
      await Promise.all(ids.map(async (h) => (results[h] = (await read(h)).counts)));
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      return void res.status(200).json({ enabled: true, results });
    }
    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store');
      const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}) as { ids?: unknown; verdict?: unknown; reason?: unknown };
      const ids = (Array.isArray(body.ids) ? body.ids : []).map((x) => String(x).toLowerCase()).filter((x) => HASH.test(x)).slice(0, 6);
      const verdict = body.verdict === 'legit' ? 'legit' : body.verdict === 'scam' ? 'scam' : null;
      const reason = REASONS.includes(body.reason as Reason) ? (body.reason as Reason) : null;
      if (!ids.length || !verdict) return void res.status(400).json({ error: 'ids and verdict are required' });
      const ip = header(req, 'x-forwarded-for').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
      if (!allow(ip, ids)) return void res.status(429).json({ error: 'thanks — you already reported this recently' });
      const results: Record<string, Counts> = {};
      for (const h of ids) results[h] = await bump(h, verdict, reason);
      return void res.status(200).json({ ok: true, results });
    }
    return void res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error('reports failed:', e instanceof Error ? e.message : e);
    return void res.status(502).json({ error: 'reports are unavailable right now' });
  }
}

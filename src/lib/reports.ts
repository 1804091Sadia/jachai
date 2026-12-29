// Community reports client. Only SHA-256 hashes of contacts leave the device.

import type { Identifier } from '../engine/types.ts';

const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

export type Reason = 'asked_fee' | 'no_job' | 'fake_company' | 'harassment' | 'got_paid' | 'real_job';

export interface Counts {
  scam: number;
  legit: number;
  reasons: Partial<Record<Reason, number>>;
  updated: string | null;
}

export async function hashId(id: Identifier): Promise<string> {
  const data = new TextEncoder().encode(`jachai:${id.kind}:${id.value.trim().toLowerCase()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function fetchCounts(ids: Identifier[]): Promise<{ enabled: boolean; byId: Map<string, Counts> }> {
  const hashes = await Promise.all(ids.map(hashId));
  const byId = new Map<string, Counts>();
  if (!hashes.length) return { enabled: true, byId };
  try {
    const r = await fetch(`${API_BASE}/api/reports?ids=${hashes.join(',')}`);
    if (!r.ok) return { enabled: false, byId };
    const j = (await r.json()) as { results?: Record<string, Counts> };
    ids.forEach((id, i) => {
      const c = j.results?.[hashes[i]];
      if (c) byId.set(`${id.kind}:${id.value}`, c);
    });
    return { enabled: true, byId };
  } catch {
    return { enabled: false, byId };
  }
}

export async function sendReport(ids: Identifier[], verdict: 'scam' | 'legit', reason: Reason): Promise<'ok' | 'limit' | 'fail'> {
  try {
    const r = await fetch(`${API_BASE}/api/reports`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids: await Promise.all(ids.map(hashId)), verdict, reason }),
    });
    if (r.status === 429) return 'limit';
    return r.ok ? 'ok' : 'fail';
  } catch {
    return 'fail';
  }
}

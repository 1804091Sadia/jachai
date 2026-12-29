// "My jobs": a tiny application tracker stored on the device.

import { useCallback, useEffect, useState } from 'react';
import type { Category, Level } from '../engine/types.ts';
import { load, save } from './storage.ts';

export type Status = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected' | 'scam';

export interface SavedJob {
  id: string;
  title: string;
  company?: string;
  text: string;
  level: Level;
  risk: number;
  category: Category;
  status: Status;
  note: string;
  deadline?: string;
  savedAt: number;
}

const KEY = 'jachai.saved';

export function useTracker() {
  const [items, setItems] = useState<SavedJob[]>(() => load<SavedJob[]>(KEY, []));
  useEffect(() => save(KEY, items), [items]);
  const add = useCallback((j: SavedJob) => setItems((xs) => [j, ...xs.filter((x) => x.text !== j.text)].slice(0, 100)), []);
  const update = useCallback((id: string, patch: Partial<SavedJob>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x))), []);
  const remove = useCallback((id: string) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  return { items, add, update, remove };
}

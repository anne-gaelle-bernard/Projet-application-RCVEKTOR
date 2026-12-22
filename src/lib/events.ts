// The driver's own calendar entries (races, practice sessions, other events), kept on the phone.
import { useSyncExternalStore } from 'react';
import { Prefs } from './storage';

const KEY = 'myEvents';

export type EventKind = 'race' | 'practice' | 'event';
export type MyEvent = { id: string; kind: EventKind; name: string; date: number; place: string | null };

let list: MyEvent[] = [];
const listeners = new Set<() => void>();
const show = (next: MyEvent[]) => { list = next; listeners.forEach((l) => l()); };

const loaded = Prefs.get(KEY)
  .then((raw) => { if (raw) show(JSON.parse(raw)); })
  .catch(() => {});

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The driver's entries, oldest first. */
export function useMyEvents() {
  return useSyncExternalStore(subscribe, () => list, () => list);
}

async function store(next: MyEvent[]) {
  await Prefs.set(KEY, JSON.stringify(next));
  show(next);
}

export async function addMyEvent(e: Omit<MyEvent, 'id'>) {
  await loaded;
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  await store([...list, { ...e, id }].sort((a, b) => a.date - b.date));
}

export async function removeMyEvent(id: string) {
  await loaded;
  await store(list.filter((e) => e.id !== id));
}

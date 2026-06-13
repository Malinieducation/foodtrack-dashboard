import { writable, derived } from 'svelte/store';

export interface LocationPoint {
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  timestamp: number;
}

export interface Rider {
  riderId: string;
  riderName: string;
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  trail: LocationPoint[];
  online: boolean;
  lastSeen: number;
}

export interface LogEntry {
  id: number;
  time: string;
  msg: string;
  type: 'info' | 'success' | 'error' | 'location';
}

// ── Stores ──
export const connected = writable(false);
export const serverUrl = writable('');
export const riders = writable<Map<string, Rider>>(new Map());
export const selectedRider = writable<string | null>(null);
export const logs = writable<LogEntry[]>([]);
export const updateTimestamps = writable<number[]>([]);

export const activeRiderCount = derived(riders, ($riders) => {
  let count = 0;
  $riders.forEach((r) => { if (r.online) count++; });
  return count;
});

export const updatesPerMinute = derived(updateTimestamps, ($ts) => {
  const now = Date.now();
  return $ts.filter((t) => now - t < 60_000).length;
});

// ── Helpers ──
let logId = 0;

export function addLog(msg: string, type: LogEntry['type'] = 'info') {
  const time = new Date().toLocaleTimeString('en-US', {
    hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  logs.update((l) => [{ id: ++logId, time, msg, type }, ...l].slice(0, 80));
}

export function recordUpdate() {
  const now = Date.now();
  updateTimestamps.update((ts) => [...ts.filter((t) => now - t < 60_000), now]);
}
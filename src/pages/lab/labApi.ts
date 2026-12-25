import { ApiError } from '../../lib/api';
import type { LabSession } from '../../types/platform';

/** What the SSR Lab app on the computer offers to this page. In a normal browser it is missing. */
export interface LabHost {
  /** full: covers the screen. bar: a small timer. alert: a warning in front of other windows. */
  layout: (mode: 'full' | 'bar' | 'alert') => void;
  /** Restarts, shuts down or signs out the computer, as set in the app. */
  finish: (reason: 'time-over' | 'logout') => void;
  /** Closes the lock app, for repairs. */
  exit: () => void;
}
declare global {
  interface Window {
    ssrLab?: LabHost;
  }
}

const KEY = 'ssr-lab-key';
export const labKey = {
  read: () => {
    try {
      return localStorage.getItem(KEY) ?? '';
    } catch {
      return '';
    }
  },
  save: (value: string) => {
    try {
      if (value) localStorage.setItem(KEY, value);
      else localStorage.removeItem(KEY);
    } catch {
      // Without storage the setup code is asked again after a restart.
    }
  },
};

export async function labCall<T>(path: string, key: string, body: unknown = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/lab/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-SSR-Client': 'web', 'X-Lab-Key': key },
      body: JSON.stringify(body),
      credentials: 'omit',
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new ApiError(0, 'No connection. Please check the internet cable or Wi-Fi.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(response.status, data?.error ?? 'Something went wrong. Please try again.', data?.fieldErrors);
  return data as T;
}

export interface Beat {
  name: string;
  session: LabSession | null;
  serverNow: number;
}

/** The server's clock, carried forward by a counter that does not change when someone edits the PC's time. */
export function makeClock(serverNow: number): () => number {
  const start = performance.now();
  return () => serverNow + (performance.now() - start);
}

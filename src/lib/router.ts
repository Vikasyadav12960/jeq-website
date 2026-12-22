import { useSyncExternalStore } from 'react';

export interface Route {
  path: string;
  search: URLSearchParams;
}

/** `location.pathname` without trailing slashes, except for the root. */
function currentPath(): string {
  const trimmed = window.location.pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

function readRoute(): Route {
  return {
    path: currentPath(),
    search: new URLSearchParams(window.location.search),
  };
}

function sameRoute(a: Route, b: Route): boolean {
  return a.path === b.path && a.search.toString() === b.search.toString();
}

// The snapshot lives at module scope, so a `navigate()` fired before React has
// subscribed (for example from a page's mount effect) is never lost.
let snapshot: Route = readRoute();
const listeners = new Set<() => void>();

function refresh(): void {
  const next = readRoute();
  if (sameRoute(snapshot, next)) return;
  snapshot = next;
  for (const listener of [...listeners]) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener('popstate', refresh);
    refresh();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('popstate', refresh);
  };
}

/** Current path + query, kept in sync with back/forward and in-app `navigate`. */
export function useRoute(): Route {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => snapshot,
  );
}

/** Push or replace a history entry and notify `useRoute` subscribers. */
export function navigate(to: string, options: { replace?: boolean } = {}): void {
  const url = new URL(to, window.location.href);
  const next = `${url.pathname}${url.search}${url.hash}`;
  if (options.replace) {
    window.history.replaceState(null, '', next);
  } else {
    window.history.pushState(null, '', next);
  }
  refresh();
}

/** Build an internal href, e.g. `hrefFor('/login', { role: 'writer' })` -> `/login?role=writer`. */
export function hrefFor(path: string, params?: Record<string, string>): string {
  if (!params) return path;
  const query = new URLSearchParams(params).toString();
  return query ? `${path}?${query}` : path;
}

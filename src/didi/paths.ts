import { isFarmManager } from './store';

/**
 * Kisani Didi app routes live under /didi. Paths inside the app are written
 * without the prefix ('/tasks') and `to()` adds it, the same pattern as Ver 3.
 */
export const DIDI = '/didi';

export function isDidiPath(pathname: string): boolean {
  return pathname === DIDI || pathname.startsWith(`${DIDI}/`);
}

export function to(path: string): string {
  if (/^https?:|^tel:|^mailto:/.test(path) || isDidiPath(path)) return path;
  if (path === '/' || path === '') return DIDI;
  return `${DIDI}${path.startsWith('/') ? path : `/${path}`}`;
}

export const TAB_ROOTS = ['/home', '/tasks', '/farmers', '/bookings', '/profile'].map(to);
/** Farm Manager tabs: Home, Bookings, Attendance, My Tasks, Profile. */
export const FM_TAB_ROOTS = ['/home', '/bookings', '/attendance', '/tasks', '/profile'].map(to);

export function isTabRoot(pathname: string): boolean {
  return (isFarmManager() ? FM_TAB_ROOTS : TAB_ROOTS).includes(pathname);
}

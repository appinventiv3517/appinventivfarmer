import { accountOf, getDidi } from './store';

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

/** Farm Operator tabs: Home, Bookings, Attendance, Profile. */
export const OP_TAB_ROOTS = ['/home', '/bookings', '/attendance', '/profile'].map(to);
/** O&M tabs: Home, My Tickets, Profile. */
export const OM_TAB_ROOTS = ['/home', '/tickets', '/profile'].map(to);
/** MTCC tabs: Home, Attendance, Profile. */
export const MTCC_TAB_ROOTS = ['/home', '/attendance', '/profile'].map(to);

export function isTabRoot(pathname: string): boolean {
  return { 'kisani-didi': TAB_ROOTS, 'farm-manager': FM_TAB_ROOTS, 'farm-operator': OP_TAB_ROOTS, om: OM_TAB_ROOTS, mtcc: MTCC_TAB_ROOTS }[accountOf(getDidi())].includes(pathname);
}

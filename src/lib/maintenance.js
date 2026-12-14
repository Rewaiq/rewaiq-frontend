// Decides what to show for the current visitor. The server enforces maintenance
// on its own; nothing here is a security control.

export const MAINTENANCE_EVENT = 'rewaiq:maintenance';

// Staff need these to sign in while everyone else sees the maintenance page.
const SIGN_IN_PATHS = ['/login', '/auth/success'];

export const isMaintenanceError = (error) =>
  error?.response?.status === 503 && error.response.data?.code === 'MAINTENANCE_MODE';

export const isSignInPath = (pathname) => SIGN_IN_PATHS.includes(pathname.replace(/\/+$/, ''));

// maintenance: true | false | null (unknown). isAdmin: true | false | null (not checked yet).
export function resolveView({ maintenance, isAdmin, pathname }) {
  if (maintenance === null) return 'loading';
  if (!maintenance) return 'app';
  if (isSignInPath(pathname)) return 'app';
  if (isAdmin === null) return 'loading';
  return isAdmin ? 'admin' : 'maintenance';
}

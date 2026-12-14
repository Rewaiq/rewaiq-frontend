'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import MaintenancePage from '@/components/MaintenancePage';
import Spinner from '@/components/Spinner';
import { MAINTENANCE_EVENT, resolveView } from '@/lib/maintenance';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
// A sleeping server can take a long time to answer. Do not hold everyone on a
// spinner for it: show the app, and switch over if the answer says to.
const PATIENCE_MS = 4000;
const RECHECK_MS = 60000;

async function fetchMaintenance() {
  try {
    const res = await fetch(`${API_URL}/api/status`, { cache: 'no-store' });
    if (!res.ok) return false; // e.g. a backend without this endpoint yet
    return (await res.json()).maintenance === true;
  } catch {
    return false;
  }
}

async function fetchIsAdmin() {
  const token = localStorage.getItem('rewaiq_token');
  if (!token) return false;
  try {
    const res = await fetch(`${API_URL}/api/profile`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok && (await res.json()).user?.role === 'admin';
  } catch {
    return false;
  }
}

export default function MaintenanceGate({ children }) {
  const pathname = usePathname();
  const [maintenance, setMaintenance] = useState(null);
  const [admin, setAdmin] = useState({ token: null, value: null });

  const check = useCallback(async () => setMaintenance(await fetchMaintenance()), []);

  useEffect(() => {
    const patience = setTimeout(() => setMaintenance((m) => m ?? false), PATIENCE_MS);
    const onBlocked = () => setMaintenance(true);
    window.addEventListener(MAINTENANCE_EVENT, onBlocked);
    fetchMaintenance().then(setMaintenance);
    return () => {
      clearTimeout(patience);
      window.removeEventListener(MAINTENANCE_EVENT, onBlocked);
    };
  }, []);

  useEffect(() => {
    if (!maintenance) return undefined;
    const timer = setInterval(check, RECHECK_MS);
    return () => clearInterval(timer);
  }, [maintenance, check]);

  // Ask the server who this is, again whenever the signed in account changes.
  useEffect(() => {
    if (!maintenance) return undefined;
    const token = localStorage.getItem('rewaiq_token');
    if (admin.value !== null && admin.token === token) return undefined;
    let cancelled = false;
    fetchIsAdmin().then((value) => { if (!cancelled) setAdmin({ token, value }); });
    return () => { cancelled = true; };
  }, [maintenance, pathname, admin]);

  const stale = typeof window !== 'undefined' && admin.token !== localStorage.getItem('rewaiq_token');
  const view = resolveView({ maintenance, isAdmin: stale ? null : admin.value, pathname });

  if (view === 'loading') {
    return (
      <div style={{ minHeight: '100vh', background: '#0A1628', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner />
      </div>
    );
  }
  if (view === 'maintenance') return <MaintenancePage onRetry={() => window.location.reload()} />;

  return (
    <>
      {view === 'admin' && (
        <div role="status" style={{ background: '#D4A017', color: '#0A1628', fontSize: 12, fontWeight: 700, textAlign: 'center', padding: '8px 12px' }}>
          Maintenance mode is on. Only admins have access.{' '}
          <Link href="/admin" style={{ textDecoration: 'underline' }}>Open dashboard</Link>
        </div>
      )}
      {children}
    </>
  );
}

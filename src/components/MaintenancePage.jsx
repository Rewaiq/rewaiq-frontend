'use client';

import Link from 'next/link';
import RewaiqLogo from '@/components/RewaiqLogo';

export default function MaintenancePage({ onRetry }) {
  return (
    <main style={{ minHeight: '100vh', background: '#0A1628', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24 }}>
      <RewaiqLogo size={52} />
      <h1 style={{ fontFamily: 'var(--font-montserrat), sans-serif', fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 32 }}>
        We are improving Rewaiq
      </h1>
      <p style={{ color: '#8A9BB0', fontSize: 15, lineHeight: 1.6, maxWidth: 320, marginTop: 12 }}>
        Rewaiq is undergoing scheduled maintenance. Please check back shortly.
      </p>
      <button onClick={onRetry}
        style={{ marginTop: 28, padding: '14px 28px', borderRadius: 12, background: '#4a9eff', color: '#fff', fontSize: 14, fontWeight: 700 }}>
        Try again
      </button>
      <a href="mailto:info@rewaiq.com.ng" style={{ color: '#4a9eff', fontSize: 13, marginTop: 24 }}>
        info@rewaiq.com.ng
      </a>
      <Link href="/login" style={{ color: '#8A9BB0', fontSize: 12, marginTop: 40 }}>
        Staff sign in
      </Link>
    </main>
  );
}

'use client';

import { useEffect, useState } from 'react';
import API from '@/lib/api';

// Optional marketing emails. Off unless the person turns it on. Account emails are unaffected.
export default function MarketingConsentToggle() {
  const [optIn, setOptIn] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    API.get('/api/profile/marketing')
      .then((res) => { if (live) setOptIn(res.data.marketing_opt_in === true); })
      .catch(() => { if (live) setOptIn(null); });
    return () => { live = false; };
  }, []);

  if (optIn === null) return null;

  const toggle = async () => {
    const next = !optIn;
    setSaving(true);
    setError('');
    try {
      const res = await API.put('/api/profile/marketing', { opt_in: next });
      setOptIn(res.data.marketing_opt_in === true);
    } catch {
      setError('Could not save your choice. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ margin: '16px 20px 110px', padding: 16, borderRadius: 14, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer', color: '#fff', fontSize: 14 }}>
        <input type="checkbox" checked={optIn} disabled={saving} onChange={toggle} style={{ marginTop: 3, width: 18, height: 18 }} />
        <span>
          Send me Rewaiq news, offers and announcements by email.
          <span style={{ display: 'block', fontSize: 12, color: '#8A9BB0', marginTop: 4 }}>
            Optional. You will still get account emails such as verification codes. You can change this any time.
          </span>
        </span>
      </label>
      {error && <p style={{ color: '#ff6b6b', fontSize: 12, margin: '8px 0 0' }}>{error}</p>}
    </div>
  );
}

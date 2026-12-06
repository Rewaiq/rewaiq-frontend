'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Compass, ShieldAlert } from 'lucide-react';
import API from '@/lib/api';
import Spinner from '@/components/Spinner';
import BottomNav from '@/components/BottomNav';
import OpportunityCard from '@/components/opportunities/OpportunityCard';
import { CATEGORIES, COMPENSATION, WORK_MODES, hasToken, useAuthed } from '@/components/opportunities/constants';

const selectStyle = { flex: 1, minWidth: 0, background: '#0D1F3C', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '10px 12px', fontSize: 13, fontFamily: 'Inter, sans-serif' };

export default function OpportunitiesPage() {
  const router = useRouter();
  const authed = useAuthed();
  const [tab, setTab] = useState('all');
  const [category, setCategory] = useState('');
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [comp, setComp] = useState('');
  const [mode, setMode] = useState('');
  const [includeClosed, setIncludeClosed] = useState(false);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const reqId = useRef(0);
  const LIMIT = 20;

  useEffect(() => { const t = setTimeout(() => setQ(qInput.trim()), 350); return () => clearTimeout(t); }, [qInput]);

  const fetchPage = useCallback(async (p, append) => {
    const id = ++reqId.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError('');
    try {
      let res;
      if (tab === 'saved') {
        res = await API.get('/api/opportunities/me/saved', { params: { page: p, limit: LIMIT } });
      } else {
        const params = { page: p, limit: LIMIT };
        if (category) params.category = category;
        if (q) params.q = q;
        if (comp) params.compensation_type = comp;
        if (mode) params.work_mode = mode;
        if (includeClosed) params.include_expired = 'true';
        res = await API.get('/api/opportunities', { params });
      }
      if (id !== reqId.current) return; // a newer request superseded this one
      const list = res.data.opportunities || [];
      setItems(prev => (append ? [...prev, ...list] : list));
      setTotal(res.data.pagination?.total ?? list.length);
      setPage(p);
    } catch (e) {
      if (id !== reqId.current) return;
      if (e.response?.status !== 401) setError('We could not load opportunities. Check your connection and try again.');
    } finally {
      if (id === reqId.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [tab, category, q, comp, mode, includeClosed]);

  // Loads data whenever a filter changes; the loading flag is set inside the loader.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchPage(1, false); }, [fetchPage]);

  const toggleSave = async (o) => {
    if (!hasToken()) { router.push('/login'); return; }
    const next = !o.saved;
    setItems(prev => prev.map(x => x.id === o.id ? { ...x, saved: next } : x));
    try {
      if (next) await API.post(`/api/opportunities/${o.id}/save`);
      else {
        await API.delete(`/api/opportunities/${o.id}/save`);
        if (tab === 'saved') setItems(prev => prev.filter(x => x.id !== o.id));
      }
    } catch {
      setItems(prev => prev.map(x => x.id === o.id ? { ...x, saved: !next } : x));
    }
  };

  const chip = (active) => ({ flexShrink: 0, padding: '8px 14px', borderRadius: 20, fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', background: active ? '#4a9eff' : 'rgba(255,255,255,0.06)', color: active ? '#fff' : '#8A9BB0', border: 'none', cursor: 'pointer' });
  const hasMore = tab === 'all' && items.length < total;
  const filtersActive = category || q || comp || mode || includeClosed;

  return (
    <div style={{ minHeight: '100vh', background: '#0A1628', paddingBottom: 110 }}>
      <div style={{ padding: '16px 20px 12px', position: 'sticky', top: 0, zIndex: 10, background: '#0A1628', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#fff', fontFamily: 'Montserrat, sans-serif' }}>Opportunities</h1>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#8A9BB0' }}>Scholarships, jobs, grants and more</p>
          </div>
          {!authed && (
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button onClick={() => router.push('/login')} style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', padding: '8px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>Log in</button>
              <button onClick={() => router.push('/register')} style={{ background: '#4a9eff', color: '#fff', padding: '8px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>Join</button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={() => setTab('all')} style={chip(tab === 'all')}>Discover</button>
          <button onClick={() => { if (!authed) { router.push('/login'); return; } setTab('saved'); }} style={chip(tab === 'saved')}>Saved</button>
        </div>

        {tab === 'all' && (
          <>
            <div style={{ position: 'relative', marginTop: 12 }}>
              <Search size={16} color="#8A9BB0" style={{ position: 'absolute', left: 12, top: 12 }} />
              <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Search by title or organisation" aria-label="Search opportunities" maxLength={100}
                style={{ width: '100%', background: '#0D1F3C', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '10px 12px 10px 36px', fontSize: 14 }} />
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '12px -20px 0', padding: '0 20px 2px', scrollbarWidth: 'none' }}>
              <button onClick={() => setCategory('')} style={chip(!category)}>All</button>
              {CATEGORIES.map(c => <button key={c.id} onClick={() => setCategory(c.id)} style={chip(category === c.id)}>{c.label}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <select value={comp} onChange={(e) => setComp(e.target.value)} aria-label="Pay type" style={selectStyle}>
                <option value="">Any pay type</option>
                {Object.entries(COMPENSATION).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Work mode" style={selectStyle}>
                <option value="">Any location type</option>
                {Object.entries(WORK_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12.5, color: '#8A9BB0', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeClosed} onChange={(e) => setIncludeClosed(e.target.checked)} /> Show closed opportunities
            </label>
          </>
        )}
      </div>

      <div style={{ padding: '16px 20px' }}>
        {loading ? <Spinner /> : error ? (
          <div style={{ textAlign: 'center', padding: '50px 10px' }}>
            <ShieldAlert size={40} color="#F87171" />
            <p style={{ color: '#fff', fontWeight: 600, margin: '12px 0 6px' }}>Something went wrong</p>
            <p style={{ color: '#8A9BB0', fontSize: 13, margin: '0 0 16px' }}>{error}</p>
            <button onClick={() => fetchPage(1, false)} style={{ background: '#4a9eff', color: '#fff', padding: '10px 18px', borderRadius: 20, fontWeight: 600, fontSize: 13 }}>Try again</button>
          </div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 10px' }}>
            <Compass size={44} color="#8A9BB0" />
            <p style={{ color: '#fff', fontWeight: 600, margin: '14px 0 6px' }}>{tab === 'saved' ? 'Nothing saved yet' : filtersActive ? 'No matching opportunities' : 'No opportunities published yet'}</p>
            <p style={{ color: '#8A9BB0', fontSize: 13, margin: 0 }}>{tab === 'saved' ? 'Tap the bookmark on any opportunity to keep it here.' : filtersActive ? 'Try a different search or clear a filter.' : 'Check back soon. We add new listings after reviewing them.'}</p>
          </div>
        ) : (
          <>
            {items.map(o => <OpportunityCard key={o.id} o={o} onOpen={(id) => router.push(`/opportunities/${id}`)} onToggleSave={toggleSave} />)}
            {hasMore && (
              <button disabled={loadingMore} onClick={() => fetchPage(page + 1, true)} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', color: '#fff', padding: 12, borderRadius: 14, fontWeight: 600, fontSize: 13 }}>
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            )}
            <p style={{ margin: '20px 4px 0', fontSize: 11.5, color: 'rgba(138,155,176,0.8)', lineHeight: 1.6, textAlign: 'center' }}>
              Listings marked Verified have been checked by the Rewaiq team. All others are not yet verified. Always confirm details on the official website before you apply, and never pay to apply.
            </p>
          </>
        )}
      </div>
      {authed && <BottomNav active="opportunities" />}
    </div>
  );
}

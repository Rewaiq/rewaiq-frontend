'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Bookmark, BookmarkCheck, ShieldCheck, ShieldAlert, Lock, ExternalLink, Flag, Clock, MapPin, Globe, Banknote, Mail, Phone, X } from 'lucide-react';
import API from '@/lib/api';
import Spinner from '@/components/Spinner';
import BottomNav from '@/components/BottomNav';
import { Logo, Pill, CompensationPill } from '@/components/opportunities/OpportunityCard';
import { categoryOf, COMPENSATION_HELP, WORK_MODES, REPORT_REASONS, formatDate, deadlineLabel, isSafeUrl, hostOf, hasToken, useAuthed } from '@/components/opportunities/constants';

const section = { background: '#0D1F3C', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, padding: 16, marginBottom: 12 };
const h = { margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: '#7ec8ff', textTransform: 'uppercase', letterSpacing: 0.5 };
const body = { margin: 0, fontSize: 14, color: '#E2E8F0', lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' };

export default function OpportunityDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [o, setO] = useState(null);
  const [state, setState] = useState('loading'); // loading | ok | notfound | error
  const authed = useAuthed();
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('suspicious');
  const [details, setDetails] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    API.get(`/api/opportunities/${id}`)
      .then(r => { setO(r.data.opportunity); setState('ok'); })
      .catch(e => setState(e.response?.status === 404 ? 'notfound' : 'error'));
  }, [id]);

  const toggleSave = async () => {
    if (!hasToken()) { router.push('/login'); return; }
    const next = !o.saved;
    setO({ ...o, saved: next });
    try { next ? await API.post(`/api/opportunities/${o.id}/save`) : await API.delete(`/api/opportunities/${o.id}/save`); }
    catch { setO({ ...o, saved: !next }); }
  };

  const sendReport = async () => {
    if (!hasToken()) { router.push('/login'); return; }
    setSending(true); setReportMsg('');
    try {
      const r = await API.post(`/api/opportunities/${o.id}/report`, { reason, details: details.trim() || undefined });
      setReportMsg(r.data.message); setDetails('');
    } catch (e) {
      setReportMsg(e.response?.data?.message || 'Could not send your report. Please try again.');
    } finally { setSending(false); }
  };

  const back = () => (window.history.length > 1 ? router.back() : router.push('/opportunities'));

  if (state === 'loading') return <div style={{ minHeight: '100vh', background: '#0A1628' }}><Spinner /></div>;
  if (state !== 'ok') {
    return (
      <div style={{ minHeight: '100vh', background: '#0A1628', padding: 24, textAlign: 'center' }}>
        <ShieldAlert size={44} color="#8A9BB0" style={{ marginTop: 80 }} />
        <p style={{ color: '#fff', fontWeight: 700, margin: '14px 0 6px' }}>{state === 'notfound' ? 'Opportunity not found' : 'Something went wrong'}</p>
        <p style={{ color: '#8A9BB0', fontSize: 13, margin: '0 0 18px' }}>{state === 'notfound' ? 'It may have been removed or is not available.' : 'Please check your connection and try again.'}</p>
        <button onClick={() => router.push('/opportunities')} style={{ background: '#4a9eff', color: '#fff', padding: '10px 18px', borderRadius: 20, fontWeight: 600, fontSize: 13 }}>Browse opportunities</button>
      </div>
    );
  }

  const cat = categoryOf(o.category);
  const closed = o.is_expired;
  const urlOk = o.application_url && isSafeUrl(o.application_url);

  return (
    <div style={{ minHeight: '100vh', background: '#0A1628', paddingBottom: authed ? 110 : 40 }}>
      <div style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, background: '#0A1628', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <button onClick={back} aria-label="Back" style={{ background: 'none', display: 'flex' }}><ArrowLeft size={22} color="#fff" /></button>
        <button onClick={toggleSave} aria-label={o.saved ? 'Remove from saved' : 'Save opportunity'} style={{ background: 'none', display: 'flex', alignItems: 'center', gap: 6, color: o.saved ? '#4a9eff' : '#8A9BB0', fontSize: 13, fontWeight: 600 }}>
          {o.saved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}{o.saved ? 'Saved' : 'Save'}
        </button>
      </div>

      <div style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
          <Logo o={o} size={64} />
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: '#fff', lineHeight: 1.25, fontFamily: 'Montserrat, sans-serif', overflowWrap: 'anywhere' }}>{o.title}</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#B8C4D2', overflowWrap: 'anywhere' }}>{o.organisation}</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          <Pill color="#7ec8ff" bg="rgba(74,158,255,0.12)">{cat.single}</Pill>
          <CompensationPill type={o.compensation_type} />
          {o.work_mode && <Pill icon={Globe}>{WORK_MODES[o.work_mode]}</Pill>}
          {o.requires_registration ? <Pill icon={Lock} color="#F0C040" bg="rgba(212,160,23,0.14)">Registered users only</Pill> : <Pill icon={Globe}>Public</Pill>}
          {closed && <Pill color="#F87171" bg="rgba(248,113,113,0.14)">Closed</Pill>}
        </div>

        {/* Trust notice: only claims verification when an admin actually verified it */}
        {o.is_verified ? (
          <div style={{ ...section, background: 'rgba(26,122,74,0.12)', borderColor: 'rgba(26,122,74,0.35)', display: 'flex', gap: 10 }}>
            <ShieldCheck size={20} color="#4ADE80" style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ ...body, fontSize: 13 }}>Checked by the Rewaiq team{o.verified_at ? ` on ${formatDate(o.verified_at)}` : ''}. Details can change, so confirm everything on the official site before you apply.</p>
          </div>
        ) : (
          <div style={{ ...section, background: 'rgba(212,160,23,0.08)', borderColor: 'rgba(212,160,23,0.3)', display: 'flex', gap: 10 }}>
            <ShieldAlert size={20} color="#F0C040" style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ ...body, fontSize: 13 }}>Not yet verified by Rewaiq. Check the official source before you apply, and never pay money to apply for an opportunity.</p>
          </div>
        )}

        <div style={section}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Fact icon={Clock} label="Deadline" value={deadlineLabel(o)} sub={o.deadline && !closed ? formatDate(o.deadline) : null} warn={closed} />
            <Fact icon={Banknote} label="Payment" value={({ paid: 'Paid', funded: 'Funded', unpaid: 'Unpaid', non_monetary: 'Non monetary' })[o.compensation_type]} sub={COMPENSATION_HELP[o.compensation_type]} />
            {o.location && <Fact icon={MapPin} label="Location" value={o.location} />}
            {o.published_at && <Fact icon={Clock} label="Published" value={formatDate(o.published_at)} />}
          </div>
          {o.compensation_details && <p style={{ ...body, fontSize: 13, marginTop: 14, color: '#B8C4D2' }}>{o.compensation_details}</p>}
        </div>

        <div style={section}><p style={h}>About this opportunity</p><p style={body}>{o.description}</p></div>
        {o.eligibility && <div style={section}><p style={h}>Eligibility</p><p style={body}>{o.eligibility}</p></div>}
        {o.benefits && <div style={section}><p style={h}>Benefits</p><p style={body}>{o.benefits}</p></div>}

        {/* Application area */}
        <div style={section}>
          <p style={h}>How to apply</p>
          {closed ? (
            <p style={{ ...body, color: '#F87171' }}>Applications for this opportunity have closed.</p>
          ) : o.locked ? (
            <>
              <p style={{ ...body, marginBottom: 14 }}>The application link for this opportunity is available to registered Rewaiq users. Sign in or create a free account to continue.</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => router.push('/login')} style={{ flex: 1, background: '#4a9eff', color: '#fff', padding: 13, borderRadius: 14, fontWeight: 700, fontSize: 14 }}>Log in</button>
                <button onClick={() => router.push('/register')} style={{ flex: 1, background: 'rgba(255,255,255,0.08)', color: '#fff', padding: 13, borderRadius: 14, fontWeight: 700, fontSize: 14 }}>Create account</button>
              </div>
            </>
          ) : urlOk ? (
            <>
              <a href={o.application_url} target="_blank" rel="noopener noreferrer nofollow"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#4a9eff', color: '#fff', padding: 14, borderRadius: 14, fontWeight: 700, fontSize: 14 }}>
                Open official application page <ExternalLink size={16} />
              </a>
              <p style={{ margin: '10px 0 0', fontSize: 12, color: '#8A9BB0', textAlign: 'center' }}>Opens {hostOf(o.application_url)} in a new tab. You are leaving Rewaiq.</p>
            </>
          ) : <p style={body}>No application link is available for this listing.</p>}

          {!closed && !o.locked && (o.contact_email || o.contact_phone) && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'grid', gap: 8 }}>
              {o.contact_email && <a href={`mailto:${o.contact_email}`} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5, color: '#7ec8ff', overflowWrap: 'anywhere' }}><Mail size={15} />{o.contact_email}</a>}
              {o.contact_phone && <a href={`tel:${o.contact_phone.replace(/[^0-9+]/g, '')}`} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5, color: '#7ec8ff' }}><Phone size={15} />{o.contact_phone}</a>}
            </div>
          )}
        </div>

        {/* Report */}
        <button onClick={() => { setReportOpen(true); setReportMsg(''); }} style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '4px auto 0', background: 'none', color: '#8A9BB0', fontSize: 12.5, padding: 8 }}>
          <Flag size={14} /> Report this listing
        </button>
      </div>

      {reportOpen && (
        <div role="dialog" aria-modal="true" aria-label="Report listing" onClick={() => setReportOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 430, background: '#0D1F3C', borderRadius: '20px 20px 0 0', padding: 20, maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: 16 }}>Report this listing</p>
              <button onClick={() => setReportOpen(false)} aria-label="Close" style={{ background: 'none', display: 'flex' }}><X size={20} color="#8A9BB0" /></button>
            </div>
            {!authed ? (
              <>
                <p style={{ ...body, marginBottom: 14 }}>Please sign in so we can review your report and stop misuse.</p>
                <button onClick={() => router.push('/login')} style={{ width: '100%', background: '#4a9eff', color: '#fff', padding: 13, borderRadius: 14, fontWeight: 700 }}>Log in</button>
              </>
            ) : reportMsg && !reportMsg.toLowerCase().includes('could not') && !reportMsg.toLowerCase().includes('already') && !reportMsg.toLowerCase().includes('too many') ? (
              <p style={{ ...body, color: '#4ADE80' }}>{reportMsg}</p>
            ) : (
              <>
                <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                  {REPORT_REASONS.map(r => (
                    <label key={r.id} style={{ display: 'flex', gap: 10, alignItems: 'center', background: reason === r.id ? 'rgba(74,158,255,0.14)' : 'rgba(255,255,255,0.04)', padding: '11px 12px', borderRadius: 12, fontSize: 14, color: '#fff', cursor: 'pointer' }}>
                      <input type="radio" name="reason" checked={reason === r.id} onChange={() => setReason(r.id)} /> {r.label}
                    </label>
                  ))}
                </div>
                <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} placeholder="Tell us more (optional)"
                  style={{ width: '100%', background: '#0A1628', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 12, fontSize: 14, fontFamily: 'Inter, sans-serif', resize: 'vertical' }} />
                {reportMsg && <p style={{ color: '#F87171', fontSize: 13, margin: '8px 0 0' }}>{reportMsg}</p>}
                <button disabled={sending} onClick={sendReport} style={{ width: '100%', marginTop: 12, background: '#4a9eff', color: '#fff', padding: 13, borderRadius: 14, fontWeight: 700 }}>{sending ? 'Sending...' : 'Send report'}</button>
              </>
            )}
          </div>
        </div>
      )}
      {authed && <BottomNav active="opportunities" />}
    </div>
  );
}

function Fact({ icon: Icon, label, value, sub, warn }) {
  return (
    <div style={{ minWidth: 0 }}>
      <p style={{ margin: 0, fontSize: 11, color: '#8A9BB0', display: 'flex', alignItems: 'center', gap: 5 }}><Icon size={12} />{label}</p>
      <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: warn ? '#F87171' : '#fff', overflowWrap: 'anywhere' }}>{value}</p>
      {sub && <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#8A9BB0', lineHeight: 1.4 }}>{sub}</p>}
    </div>
  );
}

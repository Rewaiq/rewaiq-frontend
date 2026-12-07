'use client';
// Admin management for the Opportunities Hub. Rendered as a tab inside app/admin/page.js.
// Every call goes to /api/opportunities/admin/*, which the backend protects with the existing JWT + admin role check.
import { useState, useEffect, useCallback } from 'react';
import { Plus, Eye, Upload, ShieldCheck, X, Flag, List } from 'lucide-react';
import API from '@/lib/api';
import Spinner from '@/components/Spinner';
import { Logo, Pill, CompensationPill } from '@/components/opportunities/OpportunityCard';
import { CATEGORIES, COMPENSATION, WORK_MODES, REPORT_REASONS, formatDate, deadlineLabel, categoryOf } from '@/components/opportunities/constants';

const STATUS_COLOR = { draft: '#8A9BB0', pending_review: '#D4A017', published: '#4ADE80', expired: '#F87171', rejected: '#F87171', archived: '#8A9BB0' };
const STATUS_LABEL = { draft: 'Draft', pending_review: 'Pending review', published: 'Published', expired: 'Expired', rejected: 'Rejected', archived: 'Archived' };
const EMPTY = { title: '', organisation: '', description: '', category: 'scholarship', compensation_type: 'non_monetary', work_mode: '', location: '',
  deadline: '', visibility: 'public', application_url: '', eligibility: '', benefits: '', compensation_details: '', contact_email: '', contact_phone: '', image_url: '' };

const input = { width: '100%', background: '#0A1628', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '10px 12px', fontSize: 14, fontFamily: 'Inter, sans-serif' };
const btn = (bg = 'rgba(255,255,255,0.08)', color = '#fff') => ({ background: bg, color, padding: '7px 12px', borderRadius: 18, fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer' });
const errText = (e) => e.response?.data?.message || 'Request failed';

export default function AdminOpportunities() {
  const [view, setView] = useState('list'); // list | form | reports
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null); // { ok, text }
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [ask, setAsk] = useState(null); // { title, label, required, onSubmit }
  const [reports, setReports] = useState([]);
  const [reportStatus, setReportStatus] = useState('open');
  const [busy, setBusy] = useState(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await API.get('/api/opportunities/admin/list', { params: status ? { status } : {} });
      setItems(r.data.opportunities || []);
    } catch (e) { setMsg({ ok: false, text: errText(e) }); } finally { setLoading(false); }
  }, [status]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const r = await API.get('/api/opportunities/admin/reports', { params: reportStatus ? { status: reportStatus } : {} });
      setReports(r.data.reports || []);
    } catch (e) { setMsg({ ok: false, text: errText(e) }); } finally { setLoading(false); }
  }, [reportStatus]);

  // Load when the view or filter changes; loaders set their own loading flag.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { if (view === 'list') loadList(); }, [view, loadList]);
  useEffect(() => { if (view === 'reports') loadReports(); }, [view, loadReports]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const act = async (key, fn, okText) => {
    setBusy(key); setMsg(null);
    try { const r = await fn(); setMsg({ ok: true, text: okText || r?.data?.message || 'Done' }); await (view === 'reports' ? loadReports() : loadList()); return true; }
    catch (e) { setMsg({ ok: false, text: errText(e) }); return false; } finally { setBusy(null); }
  };
  const patch = (id, action, body, okText) => act(`${action}${id}`, () => API.patch(`/api/opportunities/admin/${id}/${action}`, body), okText);

  const openForm = async (id) => {
    setMsg(null);
    if (!id) { setForm(EMPTY); setEditingId(null); setView('form'); return; }
    try {
      const r = await API.get(`/api/opportunities/admin/${id}`);
      const o = r.data.opportunity;
      const next = { ...EMPTY };
      Object.keys(EMPTY).forEach(k => { next[k] = o[k] ?? ''; });
      setForm(next); setEditingId(id); setView('form');
    } catch (e) { setMsg({ ok: false, text: errText(e) }); }
  };

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const payload = { ...form };
      if (editingId) {
        const r = await API.put(`/api/opportunities/admin/${editingId}`, payload);
        setMsg({ ok: true, text: r.data.verification_reset ? `Saved. Verification was cleared because the organisation or application link changed${r.data.unpublished ? ', and the listing was unpublished' : ''}. Verify it again before publishing.` : 'Changes saved' });
      } else {
        const payloadNew = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== ''));
        const r = await API.post('/api/opportunities/admin', payloadNew);
        setEditingId(r.data.id); setMsg({ ok: true, text: 'Draft created. Preview it, then publish when ready.' });
      }
    } catch (e) { setMsg({ ok: false, text: (e.response?.data?.errors || [errText(e)]).join('. ') }); } finally { setSaving(false); }
  };

  const upload = async (file) => {
    if (!file) return;
    setUploading(true); setMsg(null);
    try {
      const fd = new FormData(); fd.append('image', file);
      const r = await API.post('/api/opportunities/admin/upload-image', fd);
      setForm(f => ({ ...f, image_url: r.data.image_url }));
    } catch (e) { setMsg({ ok: false, text: errText(e) }); } finally { setUploading(false); }
  };

  const showPreview = async (id) => {
    try { const r = await API.get(`/api/opportunities/admin/${id}`); setPreview(r.data.opportunity); }
    catch (e) { setMsg({ ok: false, text: errText(e) }); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const actionsFor = (o) => {
    const a = [];
    const id = o.id; const s = o.status; const B = (k, label, fn, c) => <button key={k} disabled={busy === `${k}${id}`} onClick={fn} style={btn(c?.[0], c?.[1])}>{label}</button>;
    a.push(B('edit', 'Edit', () => openForm(id)));
    a.push(<button key="prev" onClick={() => showPreview(id)} style={{ ...btn(), display: 'inline-flex', alignItems: 'center', gap: 4 }}><Eye size={12} />Preview</button>);
    if (s === 'draft') a.push(B('review', 'Send to review', () => patch(id, 'review')));
    if (['draft', 'pending_review', 'archived', 'expired'].includes(s)) {
      a.push(o.is_verified
        ? B('publish', 'Publish', () => patch(id, 'publish'), ['#1A7A4A', '#fff'])
        : <button key="publish" disabled title="Verify this listing first" style={{ ...btn('rgba(255,255,255,0.04)', '#8A9BB0'), cursor: 'not-allowed' }}>Publish (verify first)</button>);
    }
    if (['published', 'expired'].includes(s)) a.push(B('unpublish', 'Unpublish', () => patch(id, 'unpublish')));
    if (s === 'published') a.push(B('expire', 'Mark expired', () => patch(id, 'expire')));
    if (['draft', 'pending_review'].includes(s)) a.push(B('reject', 'Reject', () => setAsk({ title: 'Reject listing', label: 'Reason (required)', required: true, onSubmit: (reason) => patch(id, 'reject', { reason }) }), ['rgba(248,113,113,0.18)', '#F87171']));
    if (s !== 'archived') a.push(B('archive', 'Archive', () => patch(id, 'archive')));
    a.push(o.is_verified
      ? B('verify', 'Remove verification', () => setAsk({
          title: 'Remove verification',
          label: s === 'published' ? 'Reason (required). This listing is live and will be unpublished.' : 'Reason (required)',
          required: true,
          onSubmit: (notes) => patch(id, 'verify', { verified: false, notes }),
        }))
      : B('verify', 'Verify', () => setAsk({ title: 'Verify listing', label: 'What did you check? (required)', required: true, onSubmit: (notes) => patch(id, 'verify', { verified: true, notes }) }), ['rgba(74,158,255,0.2)', '#7ec8ff']));
    return a;
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <button onClick={() => { setView('list'); setMsg(null); }} style={{ ...btn(view === 'list' ? '#4a9eff' : undefined), display: 'inline-flex', alignItems: 'center', gap: 5 }}><List size={13} />Listings</button>
        <button onClick={() => { setView('reports'); setMsg(null); }} style={{ ...btn(view === 'reports' ? '#4a9eff' : undefined), display: 'inline-flex', alignItems: 'center', gap: 5 }}><Flag size={13} />User reports</button>
        <button onClick={() => openForm(null)} style={{ ...btn('#1A7A4A'), display: 'inline-flex', alignItems: 'center', gap: 5 }}><Plus size={13} />New</button>
      </div>

      {msg && <div role="status" style={{ background: msg.ok ? 'rgba(26,122,74,0.16)' : 'rgba(248,113,113,0.14)', color: msg.ok ? '#4ADE80' : '#F87171', padding: '10px 12px', borderRadius: 10, fontSize: 13, marginBottom: 12 }}>{msg.text}</div>}

      {view === 'list' && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" style={{ ...input, flex: 1 }}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button onClick={() => act('overdue', () => API.post('/api/opportunities/admin/expire-overdue'))} disabled={busy === 'overdue'} style={btn()}>Mark overdue as expired</button>
          </div>
          {loading ? <Spinner /> : items.length === 0 ? <p style={{ color: '#8A9BB0', textAlign: 'center', padding: 30 }}>No listings yet. Tap New to add one.</p> : items.map(o => (
            <div key={o.id} style={{ background: '#0D1F3C', borderRadius: 14, padding: 14, marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Logo o={o} size={44} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff', overflowWrap: 'anywhere' }}>{o.title}</p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#8A9BB0', overflowWrap: 'anywhere' }}>{o.organisation} · {categoryOf(o.category).single} · {deadlineLabel(o)}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '10px 0' }}>
                <Pill color={STATUS_COLOR[o.status]} bg="rgba(255,255,255,0.06)">{STATUS_LABEL[o.status]}</Pill>
                {o.is_expired && o.status === 'published' && <Pill color="#F87171" bg="rgba(248,113,113,0.14)">Deadline passed</Pill>}
                <Pill>{o.visibility === 'registered' ? 'Registered only' : 'Public'}</Pill>
                {o.is_verified ? <Pill icon={ShieldCheck} color="#4ADE80" bg="rgba(26,122,74,0.18)">Verified</Pill> : <Pill color="#F0C040" bg="rgba(212,160,23,0.14)">Unverified</Pill>}
                {o.open_reports > 0 && <Pill icon={Flag} color="#F87171" bg="rgba(248,113,113,0.14)">{o.open_reports} report{o.open_reports > 1 ? 's' : ''}</Pill>}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{actionsFor(o)}</div>
            </div>
          ))}
        </>
      )}

      {view === 'form' && (
        <div style={{ background: '#0D1F3C', borderRadius: 14, padding: 16 }}>
          <p style={{ margin: '0 0 6px', fontWeight: 700, color: '#fff', fontSize: 16 }}>{editingId ? `Edit listing #${editingId}` : 'New listing'}</p>
          <p style={{ margin: '0 0 14px', fontSize: 12, color: '#F0C040', lineHeight: 1.5 }}>A listing can only be published after an administrator verifies it. Changing the organisation or application link later removes the verification and takes the listing offline.</p>
          <Field label="Title *"><input value={form.title} onChange={set('title')} maxLength={200} style={input} /></Field>
          <Field label="Organisation or provider *"><input value={form.organisation} onChange={set('organisation')} maxLength={200} style={input} /></Field>
          <Field label="Category *"><select value={form.category} onChange={set('category')} style={input}>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
          <Field label="Description *"><textarea value={form.description} onChange={set('description')} rows={6} maxLength={10000} style={input} /></Field>
          <Field label="Eligibility requirements"><textarea value={form.eligibility} onChange={set('eligibility')} rows={3} maxLength={5000} style={input} /></Field>
          <Field label="Payment type *" hint="Be accurate. Funded means costs are covered. Non monetary means benefits only."><select value={form.compensation_type} onChange={set('compensation_type')} style={input}>{Object.entries(COMPENSATION).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
          <Field label="Funding or payment details"><textarea value={form.compensation_details} onChange={set('compensation_details')} rows={2} maxLength={1000} style={input} /></Field>
          <Field label="Benefits"><textarea value={form.benefits} onChange={set('benefits')} rows={2} maxLength={3000} style={input} /></Field>
          <Field label="Location"><input value={form.location} onChange={set('location')} maxLength={200} style={input} /></Field>
          <Field label="Remote, hybrid or on site"><select value={form.work_mode} onChange={set('work_mode')} style={input}><option value="">Not specified</option>{Object.entries(WORK_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Application deadline" hint="Leave empty if the opportunity has no fixed deadline."><input type="date" value={form.deadline} onChange={set('deadline')} style={input} /></Field>
          <Field label="Official application URL *" hint="Copy it from the organisation's own website."><input type="url" value={form.application_url} onChange={set('application_url')} maxLength={1000} style={input} /></Field>
          <Field label="Contact email"><input type="email" value={form.contact_email} onChange={set('contact_email')} maxLength={200} style={input} /></Field>
          <Field label="Contact phone"><input value={form.contact_phone} onChange={set('contact_phone')} maxLength={50} style={input} /></Field>
          <Field label="Who can see application details" hint="Registered only hides the application link and contacts from visitors who are not signed in."><select value={form.visibility} onChange={set('visibility')} style={input}><option value="public">Public</option><option value="registered">Registered users only</option></select></Field>
          <Field label="Image or logo (JPG, PNG or WebP, max 2MB)">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {form.image_url && <img src={form.image_url} alt="" width={56} height={56} style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover' }} />}
              <label style={{ ...btn(), display: 'inline-flex', alignItems: 'center', gap: 6 }}><Upload size={13} />{uploading ? 'Uploading...' : 'Choose image'}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} /></label>
              {form.image_url && <button type="button" onClick={() => setForm(f => ({ ...f, image_url: '' }))} style={btn('rgba(248,113,113,0.18)', '#F87171')}>Remove</button>}
            </div>
          </Field>
          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <button disabled={saving} onClick={save} style={{ ...btn('#4a9eff'), padding: '11px 18px', fontSize: 13 }}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Create draft'}</button>
            {editingId && <button onClick={() => showPreview(editingId)} style={{ ...btn(), padding: '11px 18px', fontSize: 13 }}>Preview</button>}
            <button onClick={() => setView('list')} style={{ ...btn(), padding: '11px 18px', fontSize: 13 }}>Back</button>
          </div>
        </div>
      )}

      {view === 'reports' && (
        <>
          <select value={reportStatus} onChange={(e) => setReportStatus(e.target.value)} aria-label="Filter reports" style={{ ...input, marginBottom: 12 }}>
            <option value="">All reports</option><option value="open">Open</option><option value="reviewing">Reviewing</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option>
          </select>
          {loading ? <Spinner /> : reports.length === 0 ? <p style={{ color: '#8A9BB0', textAlign: 'center', padding: 30 }}>No reports in this view.</p> : reports.map(r => (
            <div key={r.id} style={{ background: '#0D1F3C', borderRadius: 14, padding: 14, marginBottom: 10 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff', overflowWrap: 'anywhere' }}>{r.opportunity_title}</p>
              <p style={{ margin: '2px 0 8px', fontSize: 12, color: '#8A9BB0' }}>{r.organisation} · listing is {r.opportunity_status} · reported by {r.reporter_name || 'a user'} on {formatDate(r.created_at)}</p>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}><Pill color="#F0C040" bg="rgba(212,160,23,0.14)">{REPORT_REASONS.find(x => x.id === r.reason)?.label || r.reason}</Pill><Pill>{r.status}</Pill></div>
              {r.details && <p style={{ margin: '0 0 8px', fontSize: 13, color: '#E2E8F0', overflowWrap: 'anywhere' }}>{r.details}</p>}
              {r.resolution_note && <p style={{ margin: '0 0 8px', fontSize: 12, color: '#8A9BB0' }}>Note: {r.resolution_note}</p>}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button onClick={() => showPreview(r.opportunity_id)} style={btn()}>View listing</button>
                {r.status !== 'reviewing' && r.status !== 'resolved' && r.status !== 'dismissed' && <button onClick={() => act(`rv${r.id}`, () => API.patch(`/api/opportunities/admin/reports/${r.id}`, { status: 'reviewing' }), 'Marked as reviewing')} style={btn()}>Start review</button>}
                {(r.status === 'open' || r.status === 'reviewing') && <>
                  <button onClick={() => setAsk({ title: 'Resolve report', label: 'What action was taken? (optional)', required: false, onSubmit: (n) => act(`rs${r.id}`, () => API.patch(`/api/opportunities/admin/reports/${r.id}`, { status: 'resolved', resolution_note: n || undefined }), 'Report resolved') })} style={btn('#1A7A4A')}>Resolve</button>
                  <button onClick={() => setAsk({ title: 'Dismiss report', label: 'Why is it dismissed? (optional)', required: false, onSubmit: (n) => act(`ds${r.id}`, () => API.patch(`/api/opportunities/admin/reports/${r.id}`, { status: 'dismissed', resolution_note: n || undefined }), 'Report dismissed') })} style={btn()}>Dismiss</button>
                </>}
              </div>
            </div>
          ))}
        </>
      )}

      {preview && <PreviewModal o={preview} onClose={() => setPreview(null)} />}
      {ask && <AskModal ask={ask} onClose={() => setAsk(null)} />}
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <label style={{ display: 'block', marginBottom: 12 }}>
      <span style={{ display: 'block', fontSize: 12, color: '#8A9BB0', marginBottom: 5 }}>{label}</span>{children}
      {hint && <span style={{ display: 'block', fontSize: 11, color: 'rgba(138,155,176,0.7)', marginTop: 4 }}>{hint}</span>}
    </label>
  );
}

function ModalShell({ children, onClose, title }) {
  return (
    <div role="dialog" aria-modal="true" onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400, maxHeight: '88vh', overflowY: 'auto', background: '#0D1F3C', borderRadius: 18, padding: 18, border: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: 15 }}>{title}</p>
          <button onClick={onClose} aria-label="Close" style={{ background: 'none', display: 'flex' }}><X size={20} color="#8A9BB0" /></button>
        </div>{children}
      </div>
    </div>
  );
}

function AskModal({ ask, onClose }) {
  const [v, setV] = useState('');
  const can = !ask.required || v.trim().length > 0;
  return (
    <ModalShell title={ask.title} onClose={onClose}>
      <label style={{ display: 'block', fontSize: 12, color: '#8A9BB0', marginBottom: 6 }}>{ask.label}</label>
      <textarea value={v} onChange={(e) => setV(e.target.value)} rows={4} maxLength={1000} style={input} autoFocus />
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button disabled={!can} onClick={() => { ask.onSubmit(v.trim()); onClose(); }} style={{ ...btn('#4a9eff'), padding: '10px 16px', opacity: can ? 1 : 0.5 }}>Confirm</button>
        <button onClick={onClose} style={{ ...btn(), padding: '10px 16px' }}>Cancel</button>
      </div>
    </ModalShell>
  );
}

function PreviewModal({ o, onClose }) {
  const [history, setHistory] = useState(null);
  useEffect(() => {
    let live = true;
    API.get(`/api/opportunities/admin/${o.id}/verification-history`)
      .then(r => { if (live) setHistory(r.data.history || []); })
      .catch(() => { if (live) setHistory([]); });
    return () => { live = false; };
  }, [o.id]);
  const row = (k, v) => v ? <p style={{ margin: '0 0 8px', fontSize: 13, color: '#E2E8F0', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}><span style={{ color: '#8A9BB0' }}>{k}: </span>{v}</p> : null;
  return (
    <ModalShell title="Preview (what registered users see)" onClose={onClose}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
        <Logo o={o} size={52} />
        <div style={{ minWidth: 0 }}><p style={{ margin: 0, fontWeight: 700, color: '#fff', overflowWrap: 'anywhere' }}>{o.title}</p><p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#8A9BB0' }}>{o.organisation}</p></div>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        <Pill color="#7ec8ff" bg="rgba(74,158,255,0.12)">{categoryOf(o.category).single}</Pill><CompensationPill type={o.compensation_type} />
        <Pill>{o.visibility === 'registered' ? 'Registered only' : 'Public'}</Pill>
        <Pill color={STATUS_COLOR[o.status]}>{STATUS_LABEL[o.status]}</Pill>
        {o.is_verified ? <Pill color="#4ADE80" bg="rgba(26,122,74,0.18)">Verified</Pill> : <Pill color="#F0C040" bg="rgba(212,160,23,0.14)">Not verified</Pill>}
      </div>
      {row('Deadline', o.deadline ? `${formatDate(o.deadline)}${o.is_expired ? ' (closed)' : (o.days_left != null ? ` (${o.days_left} days left)` : '')}` : 'None listed')}
      {row('Location', [o.location, o.work_mode && WORK_MODES[o.work_mode]].filter(Boolean).join(', '))}
      {row('Description', o.description)}{row('Eligibility', o.eligibility)}{row('Benefits', o.benefits)}{row('Payment details', o.compensation_details)}
      {row('Application URL', o.application_url)}{row('Contact', [o.contact_email, o.contact_phone].filter(Boolean).join(' · '))}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 10, paddingTop: 10 }}>
        <p style={{ margin: '0 0 6px', fontSize: 11, color: '#F0C040', fontWeight: 700 }}>ADMIN ONLY</p>
        {row('Latest verification notes', o.verification_notes)}
        <p style={{ margin: '8px 0 4px', fontSize: 12, color: '#8A9BB0' }}>Verification history</p>
        {history === null ? <p style={{ fontSize: 12, color: '#8A9BB0', margin: 0 }}>Loading...</p> : history.length === 0 ? <p style={{ fontSize: 12, color: '#8A9BB0', margin: 0 }}>No verification recorded yet.</p> : history.map(h => (
          <div key={h.id} style={{ borderLeft: '2px solid rgba(255,255,255,0.12)', paddingLeft: 10, marginBottom: 8 }}>
            <p style={{ margin: 0, fontSize: 12.5, color: '#fff', fontWeight: 600 }}>{({ verified: 'Verified', unverified: 'Verification removed', auto_cleared: 'Cleared after edit', backfill: 'Verified earlier' })[h.action]}{h.unpublished ? ' (listing unpublished)' : ''}</p>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#8A9BB0' }}>{h.actor_name || 'System'} · {formatDate(h.created_at)}</p>
            {h.notes && <p style={{ margin: '3px 0 0', fontSize: 12, color: '#E2E8F0', overflowWrap: 'anywhere' }}>{h.notes}</p>}
            <p style={{ margin: '3px 0 0', fontSize: 11, color: '#8A9BB0', overflowWrap: 'anywhere' }}>Checked: {h.organisation_snapshot} · {h.application_url_snapshot}</p>
          </div>
        ))}{row('Rejection reason', o.rejection_reason)}{row('Published', o.published_at ? formatDate(o.published_at) : 'Not published')}
      </div>
    </ModalShell>
  );
}

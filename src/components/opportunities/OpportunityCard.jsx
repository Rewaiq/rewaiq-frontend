'use client';
import { Bookmark, BookmarkCheck, ShieldCheck, Lock, Globe, Clock, MapPin } from 'lucide-react';
import { categoryOf, COMPENSATION, WORK_MODES, deadlineLabel } from './constants';

export function Pill({ children, color = '#8A9BB0', bg = 'rgba(255,255,255,0.06)', icon: Icon }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color, background: bg, padding: '3px 8px', borderRadius: 20, whiteSpace: 'nowrap' }}>
      {Icon && <Icon size={11} />}{children}
    </span>
  );
}

export function CompensationPill({ type }) {
  const c = COMPENSATION[type] || COMPENSATION.non_monetary;
  return <Pill color={c.text} bg={c.bg}>{c.label}</Pill>;
}

export function Logo({ o, size = 52 }) {
  const Icon = categoryOf(o.category).icon;
  return o.image_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={o.image_url} alt="" width={size} height={size} loading="lazy"
      style={{ width: size, height: size, borderRadius: 12, objectFit: 'cover', background: '#142540', flexShrink: 0 }} />
  ) : (
    <div style={{ width: size, height: size, borderRadius: 12, background: 'rgba(74,158,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={size * 0.45} color="#4a9eff" />
    </div>
  );
}

export default function OpportunityCard({ o, onOpen, onToggleSave }) {
  const cat = categoryOf(o.category);
  const closed = o.is_expired;
  return (
    <div onClick={() => onOpen(o.id)} role="link" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(o.id); }}
      style={{ background: '#0D1F3C', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, padding: 14, marginBottom: 12, cursor: 'pointer', opacity: closed ? 0.7 : 1 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <Logo o={o} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#fff', lineHeight: 1.3, overflowWrap: 'anywhere' }}>{o.title}</p>
          <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#8A9BB0', overflowWrap: 'anywhere' }}>{o.organisation}</p>
        </div>
        <button aria-label={o.saved ? 'Remove from saved' : 'Save opportunity'}
          onClick={(e) => { e.stopPropagation(); onToggleSave(o); }}
          style={{ background: 'none', padding: 6, margin: -6, display: 'flex' }}>
          {o.saved ? <BookmarkCheck size={20} color="#4a9eff" /> : <Bookmark size={20} color="#8A9BB0" />}
        </button>
      </div>

      {o.summary && (
        <p style={{ margin: '10px 0 0', fontSize: 13, color: '#B8C4D2', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{o.summary}</p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        <Pill color="#7ec8ff" bg="rgba(74,158,255,0.12)">{cat.single}</Pill>
        <CompensationPill type={o.compensation_type} />
        {o.work_mode && <Pill icon={Globe}>{WORK_MODES[o.work_mode]}</Pill>}
        {o.visibility === 'registered'
          ? <Pill icon={Lock} color="#F0C040" bg="rgba(212,160,23,0.14)">Sign in to apply</Pill>
          : <Pill icon={Globe}>Public</Pill>}
        {o.is_verified && <Pill icon={ShieldCheck} color="#4ADE80" bg="rgba(26,122,74,0.18)">Verified</Pill>}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, fontSize: 12, color: closed ? '#F87171' : (o.days_left != null && o.days_left <= 7 ? '#F0C040' : '#8A9BB0') }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={12} />{deadlineLabel(o)}</span>
        {o.location && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, color: '#8A9BB0' }}><MapPin size={12} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.location}</span></span>}
      </div>
    </div>
  );
}

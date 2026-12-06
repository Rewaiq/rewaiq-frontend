// Shared labels, colours and helpers for the Opportunities Hub.
import { useSyncExternalStore } from 'react';
import {
  GraduationCap, Landmark, Briefcase, Building2, Trophy, Award, BookOpen, Laptop, Palette, FlaskConical, Compass,
} from 'lucide-react';

export const CATEGORIES = [
  { id: 'scholarship', label: 'Scholarships', single: 'Scholarship', icon: GraduationCap },
  { id: 'grant', label: 'Grants and funding', single: 'Grant', icon: Landmark },
  { id: 'internship', label: 'Internships', single: 'Internship', icon: Briefcase },
  { id: 'job', label: 'Jobs and graduate programmes', single: 'Job', icon: Building2 },
  { id: 'competition', label: 'Competitions', single: 'Competition', icon: Trophy },
  { id: 'fellowship', label: 'Fellowships', single: 'Fellowship', icon: Award },
  { id: 'training', label: 'Training and certification', single: 'Training', icon: BookOpen },
  { id: 'freelance', label: 'Freelance and remote work', single: 'Freelance', icon: Laptop },
  { id: 'creator', label: 'Creator opportunities', single: 'Creator', icon: Palette },
  { id: 'research', label: 'Research and paid surveys', single: 'Research', icon: FlaskConical },
];
export const categoryOf = (id) => CATEGORIES.find(c => c.id === id) || { id, label: id, single: id, icon: Compass };

export const COMPENSATION = {
  paid: { label: 'Paid', color: '#1A7A4A', bg: 'rgba(26,122,74,0.18)', text: '#4ADE80' },
  funded: { label: 'Funded', color: '#D4A017', bg: 'rgba(212,160,23,0.16)', text: '#F0C040' },
  unpaid: { label: 'Unpaid', color: '#8A9BB0', bg: 'rgba(138,155,176,0.16)', text: '#B8C4D2' },
  non_monetary: { label: 'Non monetary', color: '#7ec8ff', bg: 'rgba(126,200,255,0.14)', text: '#7ec8ff' },
};
export const COMPENSATION_HELP = {
  paid: 'Pays a salary, stipend or fee',
  funded: 'Covers costs or provides funding (for example tuition, grants or travel)',
  unpaid: 'No payment offered',
  non_monetary: 'Benefits such as training, mentorship or certificates, but no payment',
};
export const WORK_MODES = { remote: 'Remote', hybrid: 'Hybrid', on_site: 'On site' };

export const REPORT_REASONS = [
  { id: 'suspicious', label: 'Looks suspicious' },
  { id: 'scam', label: 'Asks for money or personal details' },
  { id: 'inaccurate', label: 'Information is wrong' },
  { id: 'expired', label: 'Already closed' },
  { id: 'other', label: 'Something else' },
];

export const formatDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('en-NG', opts) : '';

export const deadlineLabel = (o) => {
  if (o.is_expired) return o.deadline ? `Closed ${formatDate(o.deadline)}` : 'Closed';
  if (!o.deadline) return 'No deadline listed';
  if (o.days_left === 0) return 'Closes today';
  if (o.days_left === 1) return 'Closes tomorrow';
  if (o.days_left > 1 && o.days_left <= 14) return `${o.days_left} days left`;
  return `Deadline ${formatDate(o.deadline)}`;
};

export const isSafeUrl = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };
export const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const hasToken = () => { try { return !!localStorage.getItem('rewaiq_token'); } catch { return false; } };

// Hydration safe: false on the server and first render, then the real value on the client.
const noopSubscribe = () => () => {};
export const useAuthed = () => useSyncExternalStore(noopSubscribe, hasToken, () => false);

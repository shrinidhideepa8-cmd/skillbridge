const DISPLAY = {
  'node.js': 'Node.js', javascript: 'JavaScript', typescript: 'TypeScript', postgresql: 'PostgreSQL',
  mongodb: 'MongoDB', mysql: 'MySQL', sql: 'SQL', css: 'CSS', html: 'HTML', nextjs: 'Next.js',
  'ui/ux': 'UI/UX', aws: 'AWS', php: 'PHP',
};

export const skillLabel = (s) => DISPLAY[s] || s.replace(/\b\w/g, (c) => c.toUpperCase());

export const rupees = (n) => (n == null ? '—' : '₹' + Number(n).toLocaleString('en-IN'));

export function timeAgo(date) {
  const s = (Date.now() - new Date(date).getTime()) / 1000;
  if (s < 60) return 'just now';
  const m = s / 60;
  if (m < 60) return `${Math.floor(m)} min ago`;
  const h = m / 60;
  if (h < 24) return `${Math.floor(h)} h ago`;
  const d = h / 24;
  if (d < 30) return `${Math.floor(d)} d ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const clock = (date) => new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export const LEVEL_LABEL = { entry: 'Entry level', mid: 'Intermediate', senior: 'Expert' };

export const initials = (name = '') =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

// Factor colours shared by every SkillMatch visual
export const FACTOR = {
  skills: { label: 'Skills', color: 'var(--f-skills)' },
  budget: { label: 'Budget', color: 'var(--f-budget)' },
  experience: { label: 'Experience', color: 'var(--f-exp)' },
  availability: { label: 'Availability', color: 'var(--f-avail)' },
  trust: { label: 'Trust', color: 'var(--f-trust)' },
};

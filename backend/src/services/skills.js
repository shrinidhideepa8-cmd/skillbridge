// People write the same skill many ways ("ReactJS", "react.js", "React").
// Everything is normalised to one canonical key before comparing.

const ALIASES = {
  reactjs: 'react',
  'react.js': 'react',
  'react js': 'react',
  'node': 'node.js',
  nodejs: 'node.js',
  'node js': 'node.js',
  js: 'javascript',
  es6: 'javascript',
  ts: 'typescript',
  postgres: 'postgresql',
  psql: 'postgresql',
  mongo: 'mongodb',
  py: 'python',
  'vue.js': 'vue',
  vuejs: 'vue',
  'next.js': 'nextjs',
  next: 'nextjs',
  'express.js': 'express',
  expressjs: 'express',
  css3: 'css',
  html5: 'html',
  tailwindcss: 'tailwind',
  'ui design': 'ui/ux',
  'ux design': 'ui/ux',
  'ui/ux design': 'ui/ux',
  ml: 'machine learning',
  'k8s': 'kubernetes',
};

// Skills that are close enough to earn partial credit for each other.
// Weight = how much of the requirement the neighbour skill covers.
const RELATED = {
  react: { nextjs: 0.7, vue: 0.4, javascript: 0.3, 'react native': 0.5 },
  nextjs: { react: 0.7 },
  vue: { react: 0.4, javascript: 0.3 },
  'react native': { react: 0.5, flutter: 0.3 },
  flutter: { 'react native': 0.3, dart: 0.6 },
  typescript: { javascript: 0.6 },
  javascript: { typescript: 0.7 },
  'node.js': { express: 0.6, javascript: 0.3 },
  express: { 'node.js': 0.7 },
  postgresql: { sql: 0.8, mysql: 0.6 },
  mysql: { sql: 0.8, postgresql: 0.6 },
  sql: { postgresql: 0.8, mysql: 0.8 },
  mongodb: { 'node.js': 0.1 },
  python: { django: 0.4, 'machine learning': 0.2 },
  django: { python: 0.5 },
  css: { tailwind: 0.6, html: 0.3 },
  tailwind: { css: 0.6 },
  figma: { 'ui/ux': 0.6 },
  'ui/ux': { figma: 0.6 },
  docker: { kubernetes: 0.4 },
  kubernetes: { docker: 0.5 },
};

export function normalizeSkill(raw) {
  const s = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return ALIASES[s] || s;
}

export function normalizeSkills(list = []) {
  return [...new Set(list.map(normalizeSkill).filter(Boolean))];
}

export function relatedCredit(required, have) {
  return RELATED[required]?.[have] ?? 0;
}

// Pretty label for display ("node.js" -> "Node.js")
const DISPLAY = {
  'node.js': 'Node.js',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  postgresql: 'PostgreSQL',
  mongodb: 'MongoDB',
  mysql: 'MySQL',
  sql: 'SQL',
  css: 'CSS',
  html: 'HTML',
  nextjs: 'Next.js',
  'ui/ux': 'UI/UX',
  aws: 'AWS',
};
export function displaySkill(key) {
  const k = normalizeSkill(key);
  return DISPLAY[k] || k.replace(/\b\w/g, (c) => c.toUpperCase());
}

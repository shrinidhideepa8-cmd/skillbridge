const required = (name, fallback) => {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
};

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  isProd,
  port: Number(process.env.PORT || 4000),
  databaseUrl: required('DATABASE_URL', isProd ? undefined : 'postgres://postgres:postgres@localhost:5432/skillbridge'),
  jwtSecret: required('JWT_SECRET', isProd ? undefined : 'dev-only-secret'),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    // Render's blueprint hands us a bare hostname or service name
    .map((o) => {
      if (/^https?:\/\//.test(o)) return o;
      return `https://${o.includes('.') ? o : `${o}.onrender.com`}`;
    }),
  seedDemo: process.env.SEED_DEMO === 'true',
};

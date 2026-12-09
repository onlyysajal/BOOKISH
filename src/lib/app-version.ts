export const APP_VERSION = (
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ||
  process.env.VERCEL_DEPLOYMENT_ID ||
  'bhikmanga-v6'
).replace(/[^a-zA-Z0-9_-]/g, '');

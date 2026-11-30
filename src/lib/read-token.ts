import crypto from 'node:crypto';

function getSecret(): string {
  return (
    process.env.BOOKISH_TOKEN_SECRET ||
    `bookish-serverless-key-${process.env.VERCEL_PROJECT_ID || 'onlyysajal-bookish'}`
  );
}

export function createReadToken(bookId: string, ttlSeconds = 3600): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${bookId}.${exp}`;
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${exp}.${sig}`;
}

export function verifyReadToken(bookId: string, token: string | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `${bookId}.${exp}`;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

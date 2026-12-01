import type { NextRequest } from 'next/server';

export function getRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host');
  const host = forwardedHost || req.headers.get('host');
  const proto =
    req.headers.get('x-forwarded-proto') ||
    (host?.startsWith('localhost') || host?.startsWith('127.0.0.1')
      ? 'http'
      : 'https');
  if (host) {
    return `${proto}://${host}`.replace(/\/+$/, '');
  }
  return req.nextUrl.origin.replace(/\/+$/, '');
}

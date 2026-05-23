import { createHash } from 'crypto';
import type { NextRequest } from 'next/server';

function getSalt(): string {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    console.warn('[ip-hash] IP_HASH_SALT is not set — using ephemeral fallback. Set it in env!');
    return 'dev-only-fallback-salt';
  }
  return salt;
}

export function hashIp(ip: string): string {
  return createHash('sha256').update(`${ip}::${getSalt()}`).digest('hex');
}

export function getClientIp(req: NextRequest | Request): string {
  const headers = req.headers;
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  const real = headers.get('x-real-ip');
  if (real) return real.trim();
  const vercel = headers.get('x-vercel-forwarded-for');
  if (vercel) return vercel.split(',')[0]?.trim() || 'unknown';
  return 'unknown';
}

export function hashClientIp(req: NextRequest | Request): string {
  return hashIp(getClientIp(req));
}

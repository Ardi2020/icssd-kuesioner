'use client';

import FingerprintJS from '@fingerprintjs/fingerprintjs';

let cached: Promise<string> | null = null;

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    let h = 0;
    for (let i = 0; i < input.length; i++) {
      h = (h << 5) - h + input.charCodeAt(i);
      h |= 0;
    }
    return `nocrypto_${Math.abs(h).toString(16)}`;
  }
  const buf = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function getFingerprintHash(): Promise<string> {
  if (cached) return cached;
  cached = (async () => {
    try {
      const fp = await FingerprintJS.load();
      const result = await fp.get();
      return sha256Hex(result.visitorId);
    } catch (err) {
      console.warn('[fingerprint] failed', err);
      return sha256Hex(`fallback_${navigator.userAgent}_${screen.width}x${screen.height}`);
    }
  })();
  return cached;
}

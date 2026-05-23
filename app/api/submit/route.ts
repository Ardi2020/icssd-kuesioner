import { NextResponse, type NextRequest } from 'next/server';
import { and, eq, gte, or } from 'drizzle-orm';
import { db } from '@/db/client';
import { responses, sessions, auditLog } from '@/db/schema';
import { submissionSchema } from '@/lib/validation';
import { classifyStatus } from '@/lib/attention-check';
import { hashClientIp } from '@/lib/ip-hash';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation_failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const ipHash = hashClientIp(req);
  const userAgent = req.headers.get('user-agent') ?? null;
  const referer = req.headers.get('referer') ?? null;

  // Duration: use client startedAt, fall back to session.createdAt
  let startedAtMs: number | null = data.startedAt ? Date.parse(data.startedAt) : null;
  try {
    const existingSession = await db
      .select({ createdAt: sessions.createdAt })
      .from(sessions)
      .where(eq(sessions.id, data.sessionId))
      .limit(1);
    if (existingSession[0]?.createdAt) {
      startedAtMs = new Date(existingSession[0].createdAt).getTime();
    }
  } catch (e) {
    console.warn('[submit] session lookup failed', e);
  }
  const durationSeconds = startedAtMs
    ? Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000))
    : 0;

  // Duplicate check: same IP hash OR same fingerprint within 24h
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let isDuplicate = false;
  try {
    const conditions = [eq(responses.ipHash, ipHash)];
    if (data.fingerprint) conditions.push(eq(responses.fingerprint, data.fingerprint));
    const dup = await db
      .select({ id: responses.id })
      .from(responses)
      .where(and(or(...conditions), gte(responses.submittedAt, cutoff)))
      .limit(1);
    if (dup.length > 0) isDuplicate = true;
  } catch (e) {
    console.warn('[submit] duplicate check failed', e);
  }

  if (isDuplicate) {
    try {
      await db.insert(auditLog).values({
        sessionId: data.sessionId,
        eventType: 'duplicate_blocked',
        eventData: JSON.stringify({ ipHash, fingerprint: data.fingerprint }),
        ipHash,
      });
    } catch { /* ignore */ }
    return NextResponse.json({ error: 'duplicate' }, { status: 409 });
  }

  const status = classifyStatus(data, durationSeconds, { isDuplicate: false });

  try {
    await db.insert(responses).values({
      sessionId: data.sessionId,
      group: data.group,
      age: data.age,
      gender: data.gender,
      education: data.education,
      location: data.location,
      aiFreq: data.aiFreq,
      pe1: data.pe1, pe2: data.pe2, pe3: data.pe3, pe4: data.pe4,
      ee1: data.ee1, ee2: data.ee2, ee3: data.ee3, ee4: data.ee4,
      si1: data.si1, si2: data.si2, si3: data.si3, si4: data.si4,
      fc1: data.fc1, fc2: data.fc2, fc3: data.fc3, fc4: data.fc4,
      hm1: data.hm1, hm2: data.hm2, hm3: data.hm3, hm4: data.hm4,
      aia1: data.aia1, aia2: data.aia2, aia3: data.aia3, aia4: data.aia4,
      aav1: data.aav1, aav2: data.aav2, aav3: data.aav3, aav4: data.aav4,
      bi1: data.bi1, bi2: data.bi2, bi3: data.bi3, bi4: data.bi4,
      paics_s1: data.paics_s1, paics_s2: data.paics_s2,
      paics_e1: data.paics_e1, paics_e2: data.paics_e2,
      paics_v1: data.paics_v1, paics_v2: data.paics_v2,
      attn1: data.attn1,
      attn2: data.attn2,
      languageUsed: data.languageUsed,
      durationSeconds,
      status,
      ipHash,
      fingerprint: data.fingerprint ?? null,
      userAgent,
      referer,
    });

    try {
      await db
        .insert(sessions)
        .values({
          id: data.sessionId,
          completed: true,
          completedAt: new Date(),
          ipHash,
          fingerprint: data.fingerprint ?? null,
          userAgent,
          language: data.languageUsed,
        })
        .onConflictDoUpdate({
          target: sessions.id,
          set: { completed: true, completedAt: new Date(), lastActiveAt: new Date() },
        });
    } catch (e) {
      console.warn('[submit] session upsert failed', e);
    }
  } catch (e) {
    console.error('[submit] insert failed', e);
    return NextResponse.json({ error: 'db_insert_failed' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status, durationSeconds });
}

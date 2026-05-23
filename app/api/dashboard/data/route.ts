/**
 * GET /api/dashboard/data — full responses dump for the dashboard
 * Auth: httpOnly cookie set by /api/dashboard/auth
 */
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db/client';
import { responses } from '@/db/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthed(req: NextRequest): boolean {
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken) return false;
  const c = req.cookies.get('icssd_dash');
  return !!c && c.value === adminToken;
}

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  try {
    const rows = await db.select().from(responses).orderBy(responses.submittedAt);
    return NextResponse.json({
      data: rows,
      generatedAt: new Date().toISOString(),
      count: rows.length,
    });
  } catch (e) {
    console.error('[dashboard/data] failed', e);
    return NextResponse.json({ error: 'fetch_failed' }, { status: 500 });
  }
}

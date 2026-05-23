import { NextResponse, type NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { responses } from '@/db/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function authorize(req: NextRequest): boolean {
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken) return false;
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ') && auth.slice(7).trim() === adminToken) return true;
  const qp = req.nextUrl.searchParams.get('token');
  if (qp && qp === adminToken) return true;
  return false;
}

export async function GET(req: NextRequest) {
  if (!authorize(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const totalRow = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(responses);
    const total = totalRow[0]?.count ?? 0;

    const validRow = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(responses)
      .where(sql`${responses.status} = 'valid'`);
    const validCount = validRow[0]?.count ?? 0;

    const byGroup = await db
      .select({
        group: responses.group,
        count: sql<number>`count(*)::int`,
      })
      .from(responses)
      .groupBy(responses.group);

    const byStatus = await db
      .select({
        status: responses.status,
        count: sql<number>`count(*)::int`,
      })
      .from(responses)
      .groupBy(responses.status);

    const validByGroup = await db
      .select({
        group: responses.group,
        count: sql<number>`count(*)::int`,
      })
      .from(responses)
      .where(sql`${responses.status} = 'valid'`)
      .groupBy(responses.group);

    return NextResponse.json({
      total,
      validCount,
      byGroup,
      byStatus,
      validByGroup,
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.error('[stats] failed', e);
    return NextResponse.json({ error: 'stats_failed' }, { status: 500 });
  }
}

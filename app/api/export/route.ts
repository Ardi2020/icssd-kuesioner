import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db/client';
import { responses } from '@/db/schema';
import { exportResponsesToCsv } from '@/lib/export-csv';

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
    const rows = await db.select().from(responses).orderBy(responses.submittedAt);
    const csv = exportResponsesToCsv(rows);
    const filename = `icssd-responses-${new Date().toISOString().slice(0, 10)}.csv`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    console.error('[export] failed', e);
    return NextResponse.json({ error: 'export_failed' }, { status: 500 });
  }
}

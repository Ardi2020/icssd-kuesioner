import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import DashboardClient from './_dashboard-client';

// Force this route to be rendered per-request (uses cookies, never prerender).
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const fetchCache = 'force-no-store';

export default function DashboardPage() {
  // Server-side gate: redirect to login if no cookie
  const adminToken = process.env.ADMIN_TOKEN;
  const c = cookies().get('icssd_dash');
  if (!adminToken || !c || c.value !== adminToken) {
    redirect('/dashboard/login');
  }
  return <DashboardClient />;
}

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import DashboardClient from './_dashboard-client';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  // Server-side gate: redirect to login if no cookie
  const adminToken = process.env.ADMIN_TOKEN;
  const c = cookies().get('icssd_dash');
  if (!adminToken || !c || c.value !== adminToken) {
    redirect('/dashboard/login');
  }
  return <DashboardClient />;
}

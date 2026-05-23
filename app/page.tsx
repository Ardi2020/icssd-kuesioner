import { redirect } from 'next/navigation';
import { DEFAULT_LOCALE } from '@/lib/i18n';

export default function Page({
  searchParams,
}: {
  searchParams?: { lang?: string };
}) {
  const lang = searchParams?.lang === 'en' ? 'en' : DEFAULT_LOCALE;
  redirect(`/${lang}`);
}

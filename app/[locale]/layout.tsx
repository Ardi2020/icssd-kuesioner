import { notFound } from 'next/navigation';
import { isValidLocale } from '@/lib/i18n';

export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  if (!isValidLocale(params.locale)) notFound();
  return <div data-locale={params.locale}>{children}</div>;
}

import { notFound } from 'next/navigation';
import { Info } from 'lucide-react';
import { isValidLocale, ui } from '@/lib/i18n';

export default function IneligiblePage({ params }: { params: { locale: string } }) {
  if (!isValidLocale(params.locale)) notFound();
  const locale = params.locale;
  return (
    <main className="min-h-screen bg-background">
      <div className="container max-w-xl py-16 text-center">
        <Info className="mx-auto h-16 w-16 text-muted-foreground" aria-hidden />
        <h1 className="mt-6 text-2xl font-bold text-primary sm:text-3xl">
          {ui[locale].ineligibleTitle}
        </h1>
        <p className="mt-4 text-base leading-relaxed">{ui[locale].ineligibleBody}</p>
      </div>
    </main>
  );
}

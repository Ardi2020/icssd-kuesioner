'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Clock, Languages, Type } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  locale: 'id' | 'en';
  title: string;
  subtitle: string;
  sectionTitle: string;
  description: string;
  consentLabel: string;
  consentButton: string;
  startLabel: string;
  languageToggleLabel: string;
  largerTextLabel: string;
  normalTextLabel: string;
  estimatedTime: string;
  confidentialLabel: string;
};

export function LandingClient(p: Props) {
  const router = useRouter();
  const [consented, setConsented] = useState(false);
  const [largeText, setLargeText] = useState(false);

  function toggleLargeText() {
    const next = !largeText;
    setLargeText(next);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('text-lg-mode', next);
    }
  }

  function toggleLocale() {
    const next = p.locale === 'id' ? 'en' : 'id';
    router.push(`/${next}`);
  }

  function start() {
    if (!consented) return;
    router.push(`/${p.locale}/survey`);
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex items-center justify-between py-3">
          <div className="text-sm font-medium text-muted-foreground">
            Universitas Andalas
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={largeText}
              className="inline-flex min-h-touch items-center gap-1.5 rounded-md border px-3 py-2 text-sm hover:bg-secondary"
            >
              <Type className="h-4 w-4" aria-hidden />
              {largeText ? p.normalTextLabel : p.largerTextLabel}
            </button>
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex min-h-touch items-center gap-1.5 rounded-md border px-3 py-2 text-sm hover:bg-secondary"
            >
              <Languages className="h-4 w-4" aria-hidden />
              {p.languageToggleLabel}
            </button>
          </div>
        </div>
      </header>

      <div className="container max-w-2xl py-8 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
          {p.title}
        </h1>
        <p className="mt-2 text-base text-muted-foreground">{p.subtitle}</p>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            {p.estimatedTime}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-4 w-4" aria-hidden />
            {p.confidentialLabel}
          </span>
        </div>

        <section className="mt-8 rounded-lg border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-primary">{p.sectionTitle}</h2>
          <p className="mt-3 whitespace-pre-line text-base leading-relaxed">
            {p.description}
          </p>

          <label
            className={cn(
              'mt-6 flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors',
              consented ? 'border-primary bg-primary/5' : 'hover:bg-secondary'
            )}
          >
            <input
              type="checkbox"
              checked={consented}
              onChange={(e) => setConsented(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-2 border-primary text-primary focus:ring-primary"
              aria-label={p.consentLabel}
            />
            <span className="text-base">{p.consentLabel}</span>
          </label>

          <button
            type="button"
            onClick={start}
            disabled={!consented}
            className="mt-6 inline-flex min-h-touch w-full items-center justify-center rounded-md bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {p.startLabel}
          </button>
        </section>
      </div>
    </main>
  );
}

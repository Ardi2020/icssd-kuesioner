'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Languages } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

type Props = {
  locale: Locale;
  label: string;
};

export function LanguageToggle({ locale, label }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  function toggle() {
    const next: Locale = locale === 'id' ? 'en' : 'id';
    const nextPath = pathname.replace(/^\/(id|en)(?=\/|$)/, `/${next}`);
    router.push(nextPath);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex min-h-touch items-center gap-1.5 rounded-md border px-3 py-2 text-sm hover:bg-secondary"
      aria-label={`Switch language to ${label}`}
    >
      <Languages className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

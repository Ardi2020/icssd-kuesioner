import { notFound } from 'next/navigation';
import questionBank from '@/data/question-bank.json';
import { isValidLocale, ui } from '@/lib/i18n';
import { LandingClient } from './_landing-client';

export default function LandingPage({ params }: { params: { locale: string } }) {
  if (!isValidLocale(params.locale)) notFound();
  const locale = params.locale;

  const consentSection = questionBank.sections.find((s) => s.id === 'consent')!;
  const consentItem = consentSection.items[0] as {
    id: string;
    label: { id: string; en: string };
  };

  return (
    <LandingClient
      locale={locale}
      title={ui[locale].appTitle}
      subtitle={ui[locale].appSubtitle}
      sectionTitle={consentSection.title[locale]}
      description={(consentSection as { description?: { id: string; en: string } }).description?.[locale] ?? ''}
      consentLabel={consentItem.label[locale]}
      consentButton={ui[locale].consentAccept}
      startLabel={ui[locale].start}
      languageToggleLabel={ui[locale].languageToggle}
      largerTextLabel={ui[locale].largerText}
      normalTextLabel={ui[locale].normalText}
      estimatedTime={ui[locale].estimatedTime}
      confidentialLabel={ui[locale].confidential}
    />
  );
}

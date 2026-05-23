import { notFound } from 'next/navigation';
import { isValidLocale } from '@/lib/i18n';
import { SurveyClient } from './_survey-client';

export default function SurveyPage({ params }: { params: { locale: string } }) {
  if (!isValidLocale(params.locale)) notFound();
  return <SurveyClient locale={params.locale} />;
}

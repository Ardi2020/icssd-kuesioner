'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { v4 as uuidv4 } from 'uuid';

import questionBank from '@/data/question-bank.json';
import { submissionSchema, type SubmissionInput } from '@/lib/validation';
import { ui, type Locale } from '@/lib/i18n';
import { getFingerprintHash } from '@/lib/fingerprint';
import { cn } from '@/lib/utils';

import { LikertItem } from './components/LikertItem';
import { ProgressBar } from './components/ProgressBar';
import { LanguageToggle } from './components/LanguageToggle';

type QBSection = (typeof questionBank.sections)[number];

const STEP_ORDER = [
  'demographics',
  'PE', 'EE', 'SI', 'FC', 'HM',
  'ATTN_1',
  'AIA', 'AAV', 'BI',
  'ATTN_2',
  'PAICS',
];

function getSection(id: string): QBSection | undefined {
  return (questionBank.sections as QBSection[]).find((s) => s.id === id);
}

function fieldNameForItem(itemId: string): keyof SubmissionInput {
  const map: Record<string, string> = {
    demo_group: 'group',
    demo_age: 'age',
    demo_gender: 'gender',
    demo_education: 'education',
    demo_location: 'location',
    demo_ai_freq: 'aiFreq',
    ATTN1: 'attn1',
    ATTN2: 'attn2',
  };
  return (map[itemId] ?? itemId.toLowerCase()) as keyof SubmissionInput;
}

export function SurveyClient({ locale }: { locale: Locale }) {
  const router = useRouter();
  const sessionIdRef = useRef<string>(uuidv4());
  const startedAtRef = useRef<string>(new Date().toISOString());
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const scaleLabels = questionBank.metadata.scale.labels[locale];

  useEffect(() => {
    let mounted = true;
    getFingerprintHash().then((fp) => {
      if (mounted) setFingerprint(fp);
    });
    return () => { mounted = false; };
  }, []);

  const {
    control,
    register,
    handleSubmit,
    watch,
    trigger,
    formState: { errors },
  } = useForm<SubmissionInput>({
    resolver: zodResolver(submissionSchema),
    mode: 'onChange',
    defaultValues: {
      sessionId: sessionIdRef.current,
      languageUsed: locale,
      consent: true,
    } as Partial<SubmissionInput> as SubmissionInput,
  });

  const groupValue = watch('group' as const);
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((groupValue as any) === 'other') {
      router.push(`/${locale}/ineligible`);
    }
  }, [groupValue, locale, router]);

  const steps = useMemo(
    () => STEP_ORDER.map((id) => getSection(id)).filter(Boolean) as QBSection[],
    []
  );
  const currentSection = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;

  function fieldsForStep(s: QBSection): (keyof SubmissionInput)[] {
    const out: (keyof SubmissionInput)[] = [];
    for (const it of s.items as Array<{ id: string; type?: string }>) {
      if (it.type === 'information' || it.type === 'checkbox_required') continue;
      out.push(fieldNameForItem(it.id));
    }
    return out;
  }

  async function next() {
    const fields = fieldsForStep(currentSection);
    const ok = await trigger(fields as (keyof SubmissionInput)[]);
    if (!ok) return;
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function back() {
    if (stepIndex > 0) {
      setStepIndex((i) => i - 1);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function onSubmit(values: SubmissionInput) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: SubmissionInput = {
        ...values,
        sessionId: sessionIdRef.current,
        languageUsed: locale,
        fingerprint: fingerprint ?? null,
        startedAt: startedAtRef.current,
        consent: true,
      };
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.error === 'duplicate') {
          setSubmitError(ui[locale].errorDuplicate);
        } else {
          setSubmitError(ui[locale].errorSubmit);
        }
        setSubmitting(false);
        return;
      }
      router.push(`/${locale}/completed`);
    } catch (err) {
      console.error(err);
      setSubmitError(ui[locale].errorSubmit);
      setSubmitting(false);
    }
  }

  const isLast = stepIndex === steps.length - 1;

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container max-w-2xl py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              {ui[locale].progress} ({stepIndex + 1}/{steps.length})
            </span>
            <LanguageToggle locale={locale} label={ui[locale].languageToggle} />
          </div>
          <ProgressBar value={progress} />
        </div>
      </header>

      <div ref={topRef} />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="container max-w-2xl py-6 sm:py-8"
        noValidate
      >
        <section className="rounded-lg border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-primary sm:text-xl">
            {currentSection.title[locale]}
          </h2>
          {(currentSection as { description?: { id: string; en: string } }).description?.[locale] && (
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              {(currentSection as { description?: { id: string; en: string } }).description![locale]}
            </p>
          )}

          <div className="mt-5 space-y-5">
            {currentSection.id === 'demographics'
              ? renderDemographics(currentSection, locale, register, errors)
              : renderLikertSection(
                  currentSection,
                  locale,
                  scaleLabels as Record<string, string>,
                  control,
                  errors
                )}
          </div>

          {submitError && (
            <p role="alert" className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {submitError}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={back}
              disabled={stepIndex === 0 || submitting}
              className="inline-flex min-h-touch items-center justify-center rounded-md border px-5 py-3 text-base font-medium hover:bg-secondary disabled:opacity-40"
            >
              {ui[locale].back}
            </button>
            {isLast ? (
              <button
                type="submit"
                disabled={submitting}
                className={cn(
                  'inline-flex min-h-touch items-center justify-center rounded-md bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60'
                )}
              >
                {submitting ? ui[locale].submitting : ui[locale].submit}
              </button>
            ) : (
              <button
                type="button"
                onClick={next}
                className="inline-flex min-h-touch items-center justify-center rounded-md bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:opacity-90"
              >
                {ui[locale].next}
              </button>
            )}
          </div>
        </section>
      </form>
    </main>
  );
}

// ----------------------------------------------------------------------------
// Section renderers
// ----------------------------------------------------------------------------

function renderLikertSection(
  section: QBSection,
  locale: Locale,
  scaleLabels: Record<string, string>,
  control: ReturnType<typeof useForm<SubmissionInput>>['control'],
  errors: Record<string, { message?: string } | undefined>
) {
  return (section.items as Array<{ id: string; label: { id: string; en: string } }>).map((it) => {
    const fieldName = fieldNameForItem(it.id) as string;
    const err = (errors as Record<string, { message?: string } | undefined>)[fieldName];
    return (
      <LikertItem
        key={it.id}
        name={fieldName as keyof SubmissionInput as never}
        control={control as never}
        label={it.label[locale]}
        scaleLabels={scaleLabels}
        error={err?.message}
      />
    );
  });
}

function renderDemographics(
  section: QBSection,
  locale: Locale,
  register: ReturnType<typeof useForm<SubmissionInput>>['register'],
  errors: Record<string, { message?: string } | undefined>
) {
  return (
    section.items as Array<{
      id: string;
      type: string;
      label: { id: string; en: string };
      options?: Array<{ value: string; label_id: string; label_en: string }>;
    }>
  ).map((it) => {
    const fieldName = fieldNameForItem(it.id) as string;
    const err = (errors as Record<string, { message?: string } | undefined>)[fieldName];
    return (
      <fieldset
        key={it.id}
        className={cn('rounded-md border p-4', err && 'border-destructive')}
      >
        <legend className="px-1 text-base font-medium">
          {it.label[locale]} <span className="text-destructive">*</span>
        </legend>
        <div className="mt-3 grid gap-2">
          {it.options?.map((opt) => (
            <label
              key={opt.value}
              className="flex min-h-touch cursor-pointer items-center gap-3 rounded-md border p-3 hover:bg-secondary"
            >
              <input
                type="radio"
                value={opt.value}
                {...register(fieldName as keyof SubmissionInput as never)}
                className="h-5 w-5 border-2 text-primary focus:ring-primary"
              />
              <span className="text-base">
                {locale === 'id' ? opt.label_id : opt.label_en}
              </span>
            </label>
          ))}
        </div>
        {err?.message && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {err.message}
          </p>
        )}
      </fieldset>
    );
  });
}

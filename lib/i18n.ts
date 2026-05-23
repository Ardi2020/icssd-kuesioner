export type Locale = 'id' | 'en';

export const LOCALES: Locale[] = ['id', 'en'];
export const DEFAULT_LOCALE: Locale = 'id';

export function isValidLocale(value: unknown): value is Locale {
  return value === 'id' || value === 'en';
}

export function resolveLocale(input?: string | null): Locale {
  if (isValidLocale(input)) return input;
  return DEFAULT_LOCALE;
}

export function detectLocale(acceptLanguage?: string | null, override?: string | null): Locale {
  if (isValidLocale(override)) return override;
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const lower = acceptLanguage.toLowerCase();
  if (lower.startsWith('id') || lower.includes(',id')) return 'id';
  if (lower.startsWith('en') || lower.includes(',en')) return 'en';
  return DEFAULT_LOCALE;
}

export const ui = {
  id: {
    appTitle: 'Penerimaan AI di Indonesia',
    appSubtitle: 'Studi Penelitian — Universitas Andalas',
    consentAccept: 'Saya setuju dan ingin berpartisipasi',
    start: 'Mulai',
    next: 'Lanjut',
    back: 'Kembali',
    submit: 'Kirim Jawaban',
    submitting: 'Mengirim...',
    progress: 'Kemajuan',
    requiredField: 'Wajib diisi',
    selectOne: 'Pilih satu',
    languageToggle: 'English',
    largerText: 'Perbesar Teks',
    normalText: 'Teks Normal',
    estimatedTime: 'Estimasi waktu: 10-12 menit',
    confidential: 'Anonim & Rahasia',
    errorSubmit: 'Gagal mengirim. Mohon coba lagi.',
    errorDuplicate: 'Anda sudah pernah mengirim jawaban dari perangkat ini.',
    errorIncomplete: 'Mohon lengkapi semua pertanyaan.',
    completedTitle: 'Terima Kasih!',
    completedBody:
      'Jawaban Anda telah tercatat. Partisipasi Anda sangat berarti bagi penelitian penerimaan AI di Indonesia.',
    ineligibleTitle: 'Terima Kasih atas Minat Anda',
    ineligibleBody:
      'Studi ini ditujukan untuk Guru, Mahasiswa, atau Profesional non-akademik. Anda dipersilakan menutup halaman ini.',
  },
  en: {
    appTitle: 'AI Acceptance in Indonesia',
    appSubtitle: 'Research Study — Universitas Andalas',
    consentAccept: 'I agree and wish to participate',
    start: 'Start',
    next: 'Next',
    back: 'Back',
    submit: 'Submit Responses',
    submitting: 'Submitting...',
    progress: 'Progress',
    requiredField: 'Required',
    selectOne: 'Select one',
    languageToggle: 'Bahasa Indonesia',
    largerText: 'Larger Text',
    normalText: 'Normal Text',
    estimatedTime: 'Estimated time: 10-12 minutes',
    confidential: 'Anonymous & Confidential',
    errorSubmit: 'Submission failed. Please try again.',
    errorDuplicate: 'A response from this device has already been recorded.',
    errorIncomplete: 'Please answer all questions.',
    completedTitle: 'Thank You!',
    completedBody:
      'Your response has been recorded. Your participation contributes meaningfully to research on AI acceptance in Indonesia.',
    ineligibleTitle: 'Thank You for Your Interest',
    ineligibleBody:
      'This study is intended for Teachers, University Students, or Non-Academic Professionals. You may close this page.',
  },
} as const;

export function t(locale: Locale, key: keyof typeof ui.id): string {
  return ui[locale][key];
}

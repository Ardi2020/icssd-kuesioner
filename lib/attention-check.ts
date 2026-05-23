import type { SubmissionInput } from './validation';

export type SubmissionStatus =
  | 'valid'
  | 'failed_attention_check'
  | 'incomplete'
  | 'too_fast'
  | 'duplicate'
  | 'opt_out';

export const MIN_DURATION_SECONDS = 180;
export const MAX_DURATION_SECONDS = 3600;

export function checkAttention1(value: number): boolean {
  return value === 6;
}

export function checkAttention2(value: number): boolean {
  return value >= 5 && value <= 7;
}

export function classifyStatus(
  response: SubmissionInput,
  durationSeconds: number,
  opts?: { isDuplicate?: boolean }
): SubmissionStatus {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if ((response as any).group === 'other') return 'opt_out';

  if (opts?.isDuplicate) return 'duplicate';

  if (durationSeconds < MIN_DURATION_SECONDS) return 'too_fast';

  if (!checkAttention1(response.attn1) || !checkAttention2(response.attn2)) {
    return 'failed_attention_check';
  }

  return 'valid';
}

import { z } from 'zod';

const likert = z.number().int().min(1).max(7);

export const groupSchema = z.enum(['teacher', 'student', 'professional']);
export const ageSchema = z.enum(['lt20', '20_29', '30_39', '40_49', '50_plus']);
export const genderSchema = z.enum(['male', 'female', 'prefer_not']);
export const educationSchema = z.enum(['sma', 'd3', 's1', 's2', 's3']);
export const locationSchema = z.enum(['city_capital', 'city_other', 'regency', 'rural']);
export const aiFreqSchema = z.enum(['never', 'rare', 'sometimes', 'often', 'daily']);
export const languageSchema = z.enum(['id', 'en']);

export const submissionSchema = z.object({
  sessionId: z.string().uuid(),

  // Demographics
  group: groupSchema,
  age: ageSchema,
  gender: genderSchema,
  education: educationSchema,
  location: locationSchema,
  aiFreq: aiFreqSchema,

  // UTAUT2
  pe1: likert, pe2: likert, pe3: likert, pe4: likert,
  ee1: likert, ee2: likert, ee3: likert, ee4: likert,
  si1: likert, si2: likert, si3: likert, si4: likert,
  fc1: likert, fc2: likert, fc3: likert, fc4: likert,
  hm1: likert, hm2: likert, hm3: likert, hm4: likert,

  // AI Anxiety + Algorithm Aversion
  aia1: likert, aia2: likert, aia3: likert, aia4: likert,
  aav1: likert, aav2: likert, aav3: likert, aav4: likert,

  // Behavioral Intention
  bi1: likert, bi2: likert, bi3: likert, bi4: likert,

  // PAICS
  paics_s1: likert, paics_s2: likert,
  paics_e1: likert, paics_e2: likert,
  paics_v1: likert, paics_v2: likert,

  // Attention checks
  attn1: likert,
  attn2: likert,

  // Metadata
  languageUsed: languageSchema,
  fingerprint: z.string().min(1).max(128).optional().nullable(),
  consent: z.literal(true),
  startedAt: z.string().datetime().optional(),
});

export type SubmissionInput = z.infer<typeof submissionSchema>;

export const sessionStartSchema = z.object({
  language: languageSchema,
  fingerprint: z.string().min(1).max(128).optional().nullable(),
});
export type SessionStartInput = z.infer<typeof sessionStartSchema>;

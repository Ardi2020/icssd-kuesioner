import Papa from 'papaparse';
import type { ResponseRow } from '@/db/schema';

const HEADERS = [
  'id',
  'submitted_at',
  'group',
  'age',
  'gender',
  'education',
  'location',
  'ai_freq',
  'PE1', 'PE2', 'PE3', 'PE4',
  'EE1', 'EE2', 'EE3', 'EE4',
  'SI1', 'SI2', 'SI3', 'SI4',
  'FC1', 'FC2', 'FC3', 'FC4',
  'HM1', 'HM2', 'HM3', 'HM4',
  'AIA1', 'AIA2', 'AIA3', 'AIA4',
  'AAV1', 'AAV2', 'AAV3', 'AAV4',
  'BI1', 'BI2', 'BI3', 'BI4',
  'PAICS_S1', 'PAICS_S2', 'PAICS_E1', 'PAICS_E2', 'PAICS_V1', 'PAICS_V2',
  'ATTN1', 'ATTN2',
  'language_used',
  'duration_seconds',
  'status',
];

function rowFromResponse(r: ResponseRow): Record<string, unknown> {
  return {
    id: r.id,
    submitted_at: r.submittedAt instanceof Date ? r.submittedAt.toISOString() : r.submittedAt,
    group: r.group,
    age: r.age,
    gender: r.gender,
    education: r.education,
    location: r.location,
    ai_freq: r.aiFreq,
    PE1: r.pe1, PE2: r.pe2, PE3: r.pe3, PE4: r.pe4,
    EE1: r.ee1, EE2: r.ee2, EE3: r.ee3, EE4: r.ee4,
    SI1: r.si1, SI2: r.si2, SI3: r.si3, SI4: r.si4,
    FC1: r.fc1, FC2: r.fc2, FC3: r.fc3, FC4: r.fc4,
    HM1: r.hm1, HM2: r.hm2, HM3: r.hm3, HM4: r.hm4,
    AIA1: r.aia1, AIA2: r.aia2, AIA3: r.aia3, AIA4: r.aia4,
    AAV1: r.aav1, AAV2: r.aav2, AAV3: r.aav3, AAV4: r.aav4,
    BI1: r.bi1, BI2: r.bi2, BI3: r.bi3, BI4: r.bi4,
    PAICS_S1: r.paics_s1, PAICS_S2: r.paics_s2,
    PAICS_E1: r.paics_e1, PAICS_E2: r.paics_e2,
    PAICS_V1: r.paics_v1, PAICS_V2: r.paics_v2,
    ATTN1: r.attn1, ATTN2: r.attn2,
    language_used: r.languageUsed,
    duration_seconds: r.durationSeconds,
    status: r.status,
  };
}

export function exportResponsesToCsv(rows: ResponseRow[]): string {
  const data = rows.map(rowFromResponse);
  return Papa.unparse(
    { fields: HEADERS, data },
    { quotes: false, header: true, newline: '\n' }
  );
}

/**
 * Database schema for ICSSD-SEA 2026 questionnaire.
 * All tables live under the "icssd" PostgreSQL schema to avoid
 * conflicts with other projects sharing the same Neon database.
 *
 * Stack: Neon Postgres + Drizzle ORM
 */

import {
  pgSchema,
  serial,
  varchar,
  integer,
  smallint,
  boolean,
  timestamp,
  text,
  index,
  pgEnum,
} from 'drizzle-orm/pg-core';

// ============================================================================
// SCHEMA NAMESPACE — all tables in "icssd" to avoid conflict with
// questionnaire-app tables (responses, sessions, audit_log) in "public"
// ============================================================================

const icssd = pgSchema('icssd');

// ============================================================================
// ENUMS — prefixed to avoid collision with any public-schema enums
// ============================================================================

export const groupEnum = pgEnum('icssd_group_type', ['teacher', 'student', 'professional']);
export const ageEnum = pgEnum('icssd_age_bucket', ['lt20', '20_29', '30_39', '40_49', '50_plus']);
export const genderEnum = pgEnum('icssd_gender', ['male', 'female', 'prefer_not']);
export const educationEnum = pgEnum('icssd_education', ['sma', 'd3', 's1', 's2', 's3']);
export const locationEnum = pgEnum('icssd_location', ['city_capital', 'city_other', 'regency', 'rural']);
export const aiFreqEnum = pgEnum('icssd_ai_freq', ['never', 'rare', 'sometimes', 'often', 'daily']);
export const languageEnum = pgEnum('icssd_language', ['id', 'en']);
export const submissionStatusEnum = pgEnum('icssd_submission_status', [
  'valid',
  'failed_attention_check',
  'incomplete',
  'too_fast',
  'duplicate',
  'opt_out',
]);

// ============================================================================
// MAIN RESPONSES TABLE  (icssd.responses)
// ============================================================================

export const responses = icssd.table(
  'responses',
  {
    id: serial('id').primaryKey(),
    sessionId: varchar('session_id', { length: 64 }).notNull().unique(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),

    group: groupEnum('group').notNull(),
    age: ageEnum('age').notNull(),
    gender: genderEnum('gender').notNull(),
    education: educationEnum('education').notNull(),
    location: locationEnum('location').notNull(),
    aiFreq: aiFreqEnum('ai_freq').notNull(),

    pe1: smallint('pe1').notNull(),
    pe2: smallint('pe2').notNull(),
    pe3: smallint('pe3').notNull(),
    pe4: smallint('pe4').notNull(),

    ee1: smallint('ee1').notNull(),
    ee2: smallint('ee2').notNull(),
    ee3: smallint('ee3').notNull(),
    ee4: smallint('ee4').notNull(),

    si1: smallint('si1').notNull(),
    si2: smallint('si2').notNull(),
    si3: smallint('si3').notNull(),
    si4: smallint('si4').notNull(),

    fc1: smallint('fc1').notNull(),
    fc2: smallint('fc2').notNull(),
    fc3: smallint('fc3').notNull(),
    fc4: smallint('fc4').notNull(),

    hm1: smallint('hm1').notNull(),
    hm2: smallint('hm2').notNull(),
    hm3: smallint('hm3').notNull(),
    hm4: smallint('hm4').notNull(),

    aia1: smallint('aia1').notNull(),
    aia2: smallint('aia2').notNull(),
    aia3: smallint('aia3').notNull(),
    aia4: smallint('aia4').notNull(),

    aav1: smallint('aav1').notNull(),
    aav2: smallint('aav2').notNull(),
    aav3: smallint('aav3').notNull(),
    aav4: smallint('aav4').notNull(),

    bi1: smallint('bi1').notNull(),
    bi2: smallint('bi2').notNull(),
    bi3: smallint('bi3').notNull(),
    bi4: smallint('bi4').notNull(),

    paics_s1: smallint('paics_s1').notNull(),
    paics_s2: smallint('paics_s2').notNull(),
    paics_e1: smallint('paics_e1').notNull(),
    paics_e2: smallint('paics_e2').notNull(),
    paics_v1: smallint('paics_v1').notNull(),
    paics_v2: smallint('paics_v2').notNull(),

    attn1: smallint('attn1').notNull(),
    attn2: smallint('attn2').notNull(),

    languageUsed: languageEnum('language_used').notNull().default('id'),
    durationSeconds: integer('duration_seconds').notNull(),
    status: submissionStatusEnum('status').notNull().default('valid'),

    ipHash: varchar('ip_hash', { length: 64 }),
    fingerprint: varchar('fingerprint', { length: 64 }),
    userAgent: text('user_agent'),
    referer: text('referer'),
  },
  (table) => ({
    idxGroup: index('icssd_idx_responses_group').on(table.group),
    idxStatus: index('icssd_idx_responses_status').on(table.status),
    idxSubmittedAt: index('icssd_idx_responses_submitted_at').on(table.submittedAt),
    idxIpHash: index('icssd_idx_responses_ip_hash').on(table.ipHash),
    idxFingerprint: index('icssd_idx_responses_fingerprint').on(table.fingerprint),
  })
);

// ============================================================================
// SESSIONS TABLE  (icssd.sessions)
// ============================================================================

export const sessions = icssd.table(
  'sessions',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }).defaultNow().notNull(),
    completed: boolean('completed').notNull().default(false),
    completedAt: timestamp('completed_at', { withTimezone: true }),

    ipHash: varchar('ip_hash', { length: 64 }),
    fingerprint: varchar('fingerprint', { length: 64 }),
    userAgent: text('user_agent'),
    language: languageEnum('language').notNull().default('id'),
  },
  (table) => ({
    idxIpHash: index('icssd_idx_sessions_ip_hash').on(table.ipHash),
    idxFingerprint: index('icssd_idx_sessions_fingerprint').on(table.fingerprint),
    idxCompleted: index('icssd_idx_sessions_completed').on(table.completed),
  })
);

// ============================================================================
// AUDIT LOG TABLE  (icssd.audit_log)
// ============================================================================

export const auditLog = icssd.table(
  'audit_log',
  {
    id: serial('id').primaryKey(),
    sessionId: varchar('session_id', { length: 64 }),
    eventType: varchar('event_type', { length: 32 }).notNull(),
    eventData: text('event_data'),
    ipHash: varchar('ip_hash', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    idxSessionId: index('icssd_idx_audit_session_id').on(table.sessionId),
    idxEventType: index('icssd_idx_audit_event_type').on(table.eventType),
    idxCreatedAt: index('icssd_idx_audit_created_at').on(table.createdAt),
  })
);

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type ResponseRow = typeof responses.$inferSelect;
export type NewResponse = typeof responses.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type AuditEvent = typeof auditLog.$inferSelect;
export type NewAuditEvent = typeof auditLog.$inferInsert;

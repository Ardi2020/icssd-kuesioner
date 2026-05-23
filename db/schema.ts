/**
 * Database schema for ICSSD-SEA 2026 questionnaire
 * Stack: Neon Postgres + Drizzle ORM
 *
 * Design principles:
 * - Wide table for responses (one row per submission, all items as columns)
 *   → makes SmartPLS CSV export trivial
 * - Separate sessions table for anti-abuse & audit
 * - Anonymized: no PII stored, IP hashed only
 */

import {
  pgTable,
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
// ENUMS
// ============================================================================

export const groupEnum = pgEnum('group_type', ['teacher', 'student', 'professional']);
export const ageEnum = pgEnum('age_bucket', ['lt20', '20_29', '30_39', '40_49', '50_plus']);
export const genderEnum = pgEnum('gender', ['male', 'female', 'prefer_not']);
export const educationEnum = pgEnum('education', ['sma', 'd3', 's1', 's2', 's3']);
export const locationEnum = pgEnum('location', ['city_capital', 'city_other', 'regency', 'rural']);
export const aiFreqEnum = pgEnum('ai_freq', ['never', 'rare', 'sometimes', 'often', 'daily']);
export const languageEnum = pgEnum('language', ['id', 'en']);
export const submissionStatusEnum = pgEnum('submission_status', [
  'valid',
  'failed_attention_check',
  'incomplete',
  'too_fast',
  'duplicate',
  'opt_out',
]);

// ============================================================================
// MAIN RESPONSES TABLE
// ============================================================================
// One row per completed questionnaire. Wide format for SmartPLS-ready export.

export const responses = pgTable(
  'responses',
  {
    // ---------- Identifiers ----------
    id: serial('id').primaryKey(),
    sessionId: varchar('session_id', { length: 64 }).notNull().unique(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),

    // ---------- Demographics ----------
    group: groupEnum('group').notNull(),
    age: ageEnum('age').notNull(),
    gender: genderEnum('gender').notNull(),
    education: educationEnum('education').notNull(),
    location: locationEnum('location').notNull(),
    aiFreq: aiFreqEnum('ai_freq').notNull(),

    // ---------- Performance Expectancy (PE) ----------
    pe1: smallint('pe1').notNull(),
    pe2: smallint('pe2').notNull(),
    pe3: smallint('pe3').notNull(),
    pe4: smallint('pe4').notNull(),

    // ---------- Effort Expectancy (EE) ----------
    ee1: smallint('ee1').notNull(),
    ee2: smallint('ee2').notNull(),
    ee3: smallint('ee3').notNull(),
    ee4: smallint('ee4').notNull(),

    // ---------- Social Influence (SI) ----------
    si1: smallint('si1').notNull(),
    si2: smallint('si2').notNull(),
    si3: smallint('si3').notNull(),
    si4: smallint('si4').notNull(),

    // ---------- Facilitating Conditions (FC) ----------
    fc1: smallint('fc1').notNull(),
    fc2: smallint('fc2').notNull(),
    fc3: smallint('fc3').notNull(),
    fc4: smallint('fc4').notNull(),

    // ---------- Hedonic Motivation (HM) ----------
    hm1: smallint('hm1').notNull(),
    hm2: smallint('hm2').notNull(),
    hm3: smallint('hm3').notNull(),
    hm4: smallint('hm4').notNull(),

    // ---------- AI Anxiety (AIA) ----------
    aia1: smallint('aia1').notNull(),
    aia2: smallint('aia2').notNull(),
    aia3: smallint('aia3').notNull(),
    aia4: smallint('aia4').notNull(),

    // ---------- Algorithm Aversion (AAV) ----------
    aav1: smallint('aav1').notNull(),
    aav2: smallint('aav2').notNull(),
    aav3: smallint('aav3').notNull(),
    aav4: smallint('aav4').notNull(),

    // ---------- Behavioral Intention (BI) ----------
    bi1: smallint('bi1').notNull(),
    bi2: smallint('bi2').notNull(),
    bi3: smallint('bi3').notNull(),
    bi4: smallint('bi4').notNull(),

    // ---------- PAICS (Perceived AI Contribution to Sustainability) ----------
    paics_s1: smallint('paics_s1').notNull(),
    paics_s2: smallint('paics_s2').notNull(),
    paics_e1: smallint('paics_e1').notNull(),
    paics_e2: smallint('paics_e2').notNull(),
    paics_v1: smallint('paics_v1').notNull(),
    paics_v2: smallint('paics_v2').notNull(),

    // ---------- Attention Checks ----------
    attn1: smallint('attn1').notNull(),
    attn2: smallint('attn2').notNull(),

    // ---------- Quality & Metadata ----------
    languageUsed: languageEnum('language_used').notNull().default('id'),
    durationSeconds: integer('duration_seconds').notNull(),
    status: submissionStatusEnum('status').notNull().default('valid'),

    // Anti-abuse (hashed for privacy)
    ipHash: varchar('ip_hash', { length: 64 }),
    fingerprint: varchar('fingerprint', { length: 64 }),
    userAgent: text('user_agent'),
    referer: text('referer'),
  },
  (table) => ({
    idxGroup: index('idx_responses_group').on(table.group),
    idxStatus: index('idx_responses_status').on(table.status),
    idxSubmittedAt: index('idx_responses_submitted_at').on(table.submittedAt),
    idxIpHash: index('idx_responses_ip_hash').on(table.ipHash),
    idxFingerprint: index('idx_responses_fingerprint').on(table.fingerprint),
  })
);

// ============================================================================
// SESSIONS TABLE (for anti-abuse + in-progress tracking)
// ============================================================================

export const sessions = pgTable(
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
    idxIpHash: index('idx_sessions_ip_hash').on(table.ipHash),
    idxFingerprint: index('idx_sessions_fingerprint').on(table.fingerprint),
    idxCompleted: index('idx_sessions_completed').on(table.completed),
  })
);

// ============================================================================
// AUDIT LOG TABLE
// ============================================================================

export const auditLog = pgTable(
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
    idxSessionId: index('idx_audit_session_id').on(table.sessionId),
    idxEventType: index('idx_audit_event_type').on(table.eventType),
    idxCreatedAt: index('idx_audit_created_at').on(table.createdAt),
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

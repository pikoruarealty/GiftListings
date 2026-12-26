// MOCK-DATA: server-side swap point. Without DATABASE_URL the sample files are served, and without
// SMS_PROVIDER one-time codes are in test mode. Commute times are a stand-in either way.
import 'server-only';
import { cache } from 'react';
import { createBlockRepository } from './catalog/block-repository';
import { createCommuteService } from './catalog/commute-service';
import { createDeveloperRepository } from './catalog/developer-repository';
import { createEventRepository } from './catalog/event-repository';
import { createProjectRepository } from './catalog/project-repository';
import { createDbLeadStore } from './db/leads';
import { createDbChallengeStore } from './db/otp';
import { createMemoryChallengeStore, createOtpService } from './otp/service';
import { loadDbCatalog } from './db/load';
import { loadMockCatalog } from './mock/catalog';
import type { BlockRepository } from './repositories/block-repository';
import type { CommuteService } from './repositories/commute-service';
import type { DeveloperRepository } from './repositories/developer-repository';
import type { EventRepository } from './repositories/event-repository';
import type { ProjectRepository } from './repositories/project-repository';
import type { VerificationToken } from './types';
import { sendBuyerOtp } from '@/lib/sms';
import { readSession, sendsRealCodes, sessionSecret } from '@/lib/session';

/**
 * SERVER-SIDE data access. The one place that decides where the catalogue comes from.
 * Pages and server actions call these; components never import data/mock, data/seed or data/db.
 */

// A live site must never fall back to the sample projects.
if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set: the live site does not serve sample data.');
}

/** Read once per request, however many repository calls the page makes. */
const load = cache(process.env.DATABASE_URL ? loadDbCatalog : loadMockCatalog);

/** The session a token stands for, or null when it is forged, old or signed with another key. */
export function getSession(token: VerificationToken | null | undefined) {
  return readSession(token, sessionSecret());
}

const otp = createOtpService({
  store: process.env.DATABASE_URL ? createDbChallengeStore() : createMemoryChallengeStore(),
  send: sendsRealCodes() ? (phone, code) => sendBuyerOtp(phone, code) : null,
  secret: () => sessionSecret(),
});

export function getOtpServer() {
  return otp;
}

const projects = createProjectRepository(load, (token) => !!getSession(token));
const developers = createDeveloperRepository(load);
const blocks = createBlockRepository(load);
const commute = createCommuteService(load);
const events = createEventRepository(load);

/** Null without a database: there is nowhere lasting to keep a lead. */
const leadStore = process.env.DATABASE_URL ? createDbLeadStore() : null;

export function getLeadStore() {
  return leadStore;
}

export function getProjectRepository(): ProjectRepository {
  return projects;
}

export function getDeveloperRepository(): DeveloperRepository {
  return developers;
}

export function getBlockRepository(): BlockRepository {
  return blocks;
}

export function getEventRepository(): EventRepository {
  return events;
}

export function getCommuteService(): CommuteService {
  return commute;
}

export type * from './types';

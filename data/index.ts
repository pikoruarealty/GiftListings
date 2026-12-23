// MOCK-DATA: server-side swap point. Without DATABASE_URL the sample files are served; lead
// verification and commute times are stand-ins either way.
import 'server-only';
import { cache } from 'react';
import { createBlockRepository } from './catalog/block-repository';
import { createCommuteService } from './catalog/commute-service';
import { createDeveloperRepository } from './catalog/developer-repository';
import { createProjectRepository } from './catalog/project-repository';
import { createDbLeadStore } from './db/leads';
import { loadDbCatalog } from './db/load';
import { loadMockCatalog } from './mock/catalog';
import { isValidMockToken } from './mock/token';
import type { BlockRepository } from './repositories/block-repository';
import type { CommuteService } from './repositories/commute-service';
import type { DeveloperRepository } from './repositories/developer-repository';
import type { ProjectRepository } from './repositories/project-repository';

/**
 * SERVER-SIDE data access. The one place that decides where the catalogue comes from.
 * Pages and server actions call these; components never import data/mock, data/seed or data/db.
 */

/** Read once per request, however many repository calls the page makes. */
const load = cache(process.env.DATABASE_URL ? loadDbCatalog : loadMockCatalog);

const projects = createProjectRepository(load, isValidMockToken);
const developers = createDeveloperRepository(load);
const blocks = createBlockRepository(load);
const commute = createCommuteService(load);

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

export function getCommuteService(): CommuteService {
  return commute;
}

export type * from './types';

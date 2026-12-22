// MOCK-DATA: server-side swap point. Return the real repositories here.
import 'server-only';
import type { BlockRepository } from './repositories/block-repository';
import type { CommuteService } from './repositories/commute-service';
import { mockCommuteService } from './mock/commute-service';
import type { DeveloperRepository } from './repositories/developer-repository';
import type { ProjectRepository } from './repositories/project-repository';
import { mockBlockRepository } from './mock/block-repository';
import { mockDeveloperRepository } from './mock/developer-repository';
import { mockProjectRepository } from './mock/project-repository';

/**
 * SERVER-SIDE data access. The one place that decides mock vs real.
 * Pages and server actions call these; components never import data/mock or data/seed.
 *
 * To plug in the real backend: return the real implementations here. Nothing else changes.
 */
export function getProjectRepository(): ProjectRepository {
  return mockProjectRepository;
}

export function getDeveloperRepository(): DeveloperRepository {
  return mockDeveloperRepository;
}

export function getBlockRepository(): BlockRepository {
  return mockBlockRepository;
}

export function getCommuteService(): CommuteService {
  return mockCommuteService;
}

export type * from './types';

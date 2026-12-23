// MOCK-DATA: the repositories over the sample data.
import { createBlockRepository } from '../catalog/block-repository';
import { createCommuteService } from '../catalog/commute-service';
import { createDeveloperRepository } from '../catalog/developer-repository';
import { createProjectRepository } from '../catalog/project-repository';
import { loadMockCatalog } from './catalog';
import { isValidMockToken } from './token';

export const mockProjectRepository = createProjectRepository(loadMockCatalog, isValidMockToken);
export const mockDeveloperRepository = createDeveloperRepository(loadMockCatalog);
export const mockBlockRepository = createBlockRepository(loadMockCatalog);
export const mockCommuteService = createCommuteService(loadMockCatalog);

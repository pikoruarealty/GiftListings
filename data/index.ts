// MOCK-DATA: server-side swap point. Without DATABASE_URL the sample files are served, and without
// SMS_PROVIDER one-time codes are in test mode. Commute times are a stand-in either way.
import 'server-only';
import { cache } from 'react';
import { getLocale } from 'next-intl/server';
import { createBlockRepository } from './catalog/block-repository';
import { createCommuteService } from './catalog/commute-service';
import { createDeveloperRepository } from './catalog/developer-repository';
import { createEventRepository } from './catalog/event-repository';
import { createInventoryRepository } from './catalog/inventory-repository';
import { localizeCatalog } from './catalog/localize';
import { createProjectRepository } from './catalog/project-repository';
import { inventoryProjectIds, loadInventory, loadSales } from './db/inventory';
import { createDbLeadStore } from './db/leads';
import { listPublishedArticles, publishedArticle } from './db/articles';
import { hasShownNews, listShownNews } from './db/news';
import { advertFor } from './db/ads';
import type { AdRepository } from './repositories/ad-repository';
import { createDbChallengeStore } from './db/otp';
import { createMemoryChallengeStore, createOtpService } from './otp/service';
import { loadDbCatalog } from './db/load';
import { loadMockCatalog } from './mock/catalog';
import type { ArticleRepository } from './repositories/article-repository';
import type { BlockRepository } from './repositories/block-repository';
import type { CommuteService } from './repositories/commute-service';
import type { DeveloperRepository } from './repositories/developer-repository';
import type { EventRepository } from './repositories/event-repository';
import type { InventoryRepository } from './repositories/inventory-repository';
import type { NewsRepository } from './repositories/news-repository';
import type { ProjectRepository } from './repositories/project-repository';
import type { VerificationToken } from './types';
import { addDays, todayInIndia } from '@/lib/dates';
import { NEWS_DAYS } from '@/lib/news/types';
import { sendBuyerOtp } from '@/lib/sms';
import { readSession, sendsRealCodes, sessionSecret } from '@/lib/session';
import { isLanguage, type Language } from '@/lib/config/consent';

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

/** The language of the page being built; English where there is no page. */
async function pageLanguage(): Promise<Language> {
  try {
    const locale = await getLocale();
    return isLanguage(locale) ? locale : 'en';
  } catch {
    return 'en';
  }
}

/** The same catalogue with approved translations in place. */
const loadTranslated = cache(async () => localizeCatalog(await load(), await pageLanguage()));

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

const tokenHolds = (token: VerificationToken) => !!getSession(token);
const projects = createProjectRepository(loadTranslated, tokenHolds);
const englishProjects = createProjectRepository(load, tokenHolds);
const developers = createDeveloperRepository(loadTranslated);
const englishDevelopers = createDeveloperRepository(load);
const blocks = createBlockRepository(loadTranslated);
const commute = createCommuteService(load);
const events = createEventRepository(load);

/** The sample files have no unit lists, so without a database there are none. */
const inventory = createInventoryRepository(
  process.env.DATABASE_URL
    ? { load: cache(loadInventory), sales: loadSales, projectIds: cache(inventoryProjectIds) }
    : {
        load: async () => ({ readings: [], units: [] }),
        sales: async () => [],
        projectIds: async () => [],
      },
  projects,
  tokenHolds,
);

/** How many headlines a part holds, over its pages. */
const NEWS_SHOWN = 500;
const newsSince = () => addDays(todayInIndia(), -NEWS_DAYS);

/** Without a database nothing has been read, so there is no news. */
const news: NewsRepository = process.env.DATABASE_URL
  ? {
      list: (part) => listShownNews(part, newsSince(), NEWS_SHOWN),
      hasAny: cache(() => hasShownNews(newsSince())),
    }
  : { list: async () => [], hasAny: async () => false };

/** Without a database there are no banners. */
const ads: AdRepository = process.env.DATABASE_URL
  ? { forPlace: advertFor }
  : { forPlace: async () => null };

/** Without a database there are no articles. */
const articles: ArticleRepository = process.env.DATABASE_URL
  ? { list: cache(listPublishedArticles), get: cache(publishedArticle) }
  : { list: async () => [], get: async () => null };

/** Null without a database: there is nowhere lasting to keep a lead. */
const leadStore = process.env.DATABASE_URL ? createDbLeadStore() : null;

export function getLeadStore() {
  return leadStore;
}

/** `english` is for what is stored or matched: a lead's project name, the assistant's facts. */
export function getProjectRepository({ english = false } = {}): ProjectRepository {
  return english ? englishProjects : projects;
}

export function getDeveloperRepository({ english = false } = {}): DeveloperRepository {
  return english ? englishDevelopers : developers;
}

export function getBlockRepository(): BlockRepository {
  return blocks;
}

export function getEventRepository(): EventRepository {
  return events;
}

export function getAdRepository(): AdRepository {
  return ads;
}

export function getArticleRepository(): ArticleRepository {
  return articles;
}

export function getNewsRepository(): NewsRepository {
  return news;
}

export function getInventoryRepository(): InventoryRepository {
  return inventory;
}

export function getCommuteService(): CommuteService {
  return commute;
}

export type * from './types';

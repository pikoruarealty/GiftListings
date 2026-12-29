import type {
  FiledFigures,
  Id,
  InventoryOptions,
  InventoryQuery,
  InventoryRow,
  Mode,
  ProjectInventory,
  UnitList,
  VerificationToken,
} from '../types';

/**
 * Units as GujRERA lists them, for published projects. Server-side only (see data/index.ts).
 *
 * Contract: open methods give counts, dates and figures for groups of units, NEVER a unit number or
 * one unit's value; `listUnits` requires a valid VerificationToken.
 */
export interface InventoryRepository {
  /** Whether any published project has a unit list: the links to the units pages show only then. */
  hasAny(): Promise<boolean>;
  /** Projects with a matching unit, current filings first, most matches first. */
  search(query: InventoryQuery): Promise<InventoryRow[]>;
  listOptions(mode: Mode): Promise<InventoryOptions>;
  /** A project's counts by size; null when it has no unit list. */
  getCounts(projectId: Id): Promise<ProjectInventory | null>;
  /** Past sale rates and filed estimates, a registration at a time; none without a filing. */
  getRates(projectId: Id): Promise<FiledFigures[]>;
  /** OTP-gated: unit by unit. */
  listUnits(projectId: Id, token: VerificationToken): Promise<UnitList | null>;
}

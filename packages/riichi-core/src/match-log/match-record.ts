import type { TileCatalog } from '../tile-catalog.js';
import type { MatchContext } from './match-context.js';
import type { KyokuEvent } from './kyoku-event.js';

/** Authoritative match state: metadata + append-only kyoku log. */
export interface MatchRecord {
  readonly rulesetId: string;
  readonly match: MatchContext;
  readonly tileCatalog: TileCatalog;
  readonly kyokuLog: readonly KyokuEvent[];
}

/** Ruleset catalog (data-driven config will live here). */

export interface RulesetMeta {
  id: string;
  displayName: string;
}

/** Placeholder entries until server-side validation is wired. */
export const RULESETS: RulesetMeta[] = [
  { id: 'riichi-default', displayName: 'Japanese riichi (default)' },
];

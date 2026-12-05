# Agent instructions (paifu-plus)

1. Read `.cursor/rules/` before changing code. Rules are the source of truth for package-specific conventions.
2. **Existing patterns first** (`.cursor/rules/existing-patterns-first.mdc`): search siblings and mirror their structure.
3. **Game WebSocket contract**: `packages/game-protocol/` — see `.cursor/rules/game-protocol.mdc` and canonical files `game-action-kind.ts`, `game-action-wire.ts`, `discard-source.ts`.
4. **Game server auth**: one Firebase verify path — `services/game-server/src/auth/verify-firebase-id-token.ts`; HTTP middleware and WebSocket join both use it.
5. **Riichi scoring**: no single-letter identifiers in `packages/riichi-core/src/scoring/`; yaku logic lives under `scoring/yaku/checkers/`.

When unsure which pattern applies, grep the package for the nearest enum or parser and match it.

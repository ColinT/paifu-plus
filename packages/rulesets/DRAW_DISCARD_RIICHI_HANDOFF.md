# Draw/discard riichi — handoff after #44

Post-merge baseline: **`origin/master`** at PR [#44](https://github.com/ColinT/paifu-plus/pull/44) (*Add agari yaku checkers (draw-discard)*). This doc is the backlog for **remaining Japanese riichi rules** in the match stack (`packages/`, `services/`, `apps/mahjong-web/`). Legacy reference behavior lives in `apps/paifu-plus` — do not copy tenhou tile indices into match code.

## What is done

### Agari shape + yaku (shape-driven)

- **Interpretations:** kokushi, chiitoitsu (ruleset mode), standard decompositions — `get-agari-interpretations.ts`, `get-standard-agari-interpretations.ts`.
- **35 pattern checkers** wired in `draw-discard-agari-yaku-definitions.ts` (yakuman through tanyao), romanized `Yaku` wire ids per `.cursor/rules/yaku-romanized-wire-names.mdc`.
- **Exclusions + yakuman strip:** `get-yaku-lines-after-exclusions.ts`; non-yakuman lines drop when any yakuman line is present.
- **Scoring path:** `get-best-winning-agari-outcome.ts` picks interpretation by `winnerGain`; **dora han** from indicators via `get-dora-han.ts`; **fu** for standard hands via `get-fu-for-standard-interpretation.ts` (wait type not modeled — ryanmen assumed).
- **Wins:** tsumo/ron replay → full han/fu/yaku/score deltas (`draw-discard-win-replay.ts`).

### Wall / dora (yonma)

- Dead wall layout, rinshan draws, kan-dora reveals, initial omote dora + ura slots on deal (`riichi-dead-wall-layout.ts`, `draw-discard-kan-wall-effects.ts`, tests in `riichi-dead-wall*.test.ts`).

### Riichi state (partial)

- **`PlayerRiichiDeclaration`** on player + wire (`player.riichiDeclaration`); **`isPlayerMenzen`** derived from melds (`@paifu/riichi-core`).
- **Kyoku scratch:** `riichiDeclaredThisTurnOriginalSeat`, `ippatsuEligibleOriginalSeat`; helpers `isIppatsuLiveForOriginalSeat`, `draw-discard-riichi-replay.ts` (declare, void ippatsu on discard/call).
- **Yaku:** riichi / daburi / open riichi / ippatsu / menzen tsumo checkers use declaration + `context.isIppatsuLive`.
- **Ankan:** excluded from agari `openMeldGroups` (`get-ankan-agari-meld-groups.ts`) for menzen/kuisagari alignment.

### Process

- Pre-commit: staged Prettier + `check:no-string-unions`; **`npm run check:static`** mirrors mahjong-web PR CI lint (see `.cursor/rules/local-checks-before-commit.mdc`).

---

## Remaining work (priority order)

### 1. Riichi declaration as a real turn (high)

**Today:** `GameActionKind.Riichi` carries `tileId` + `source` (same as discard), but replay only calls `applyRiichiDeclaration` — **no discard, no 1000 payment, no stick**, and **no legal action** in `getLegalDrawDiscardActions`.

| Item | Notes |
|------|--------|
| **Legal riichi** | Menzen, sufficient points, tenpai after discard (or declare+discard atomic action). Offer only when discard phase + valid discard exists. |
| **Apply riichi + discard** | One action: set `riichiDeclaration`, pay 1000, bump `kyoku.riichiSticks`, remove tile, push discard, advance turn / claim window like `applyDiscard`. |
| **Furiten / lock** | After riichi: no open calls; discards only; optional furiten tracking for ron (not in kernel yet). |
| **Score stick on win** | `get-agari-score-deltas.ts` already adds `riichiSticks * 1000` to winner — sticks must increment on declare and reset/carry per house rules on exhaustive/hand end. |
| **Server + UI** | Legal actions on snapshot; mahjong-web action for riichi discard. |

**Key files:** `draw-discard-replay.ts`, `draw-discard-riichi-replay.ts`, `getLegalDrawDiscardActions`, `services/game-server` claim/legal-action builders.

### 2. Situation yaku on `Yaku` enum (not wired)

These exist in `packages/game-protocol/src/yaku.ts` but have **no** `AgariYakuDefinition` / checker:

| Wire `Yaku` | Romaji | Needs |
|-------------|--------|--------|
| `Chankan` | chankan | Win on kakan / added kan tile; extend win completion beyond `isTsumo` + `winningTileId`. |
| `Haitei` | haitei | Tsumo on last live wall tile. |
| `Houtei` | houtei | Ron on last discard after final draw. |
| `Rinshan` | rinshan | Win on replacement after kan (`lastDrawnTile` from rinshan path). |
| `OpenRiichiDealIn` | open_riichi_ron | Penalty / extra line when dealing into open riichi — rules + payments TBD. |

**Design:** Extend `AgariYakuWinCompletion` (or a small discriminated `AgariWinSituation` enum) at the trust boundary where tsumo/ron/chankan are applied — checkers read context, not string parsing on `Yaku` values.

### 3. Ura dora in scoring

- Deal sets `uraIndicatorTileIds` and hides ura on wall (`draw-discard-wall.ts`, layout slots).
- **Scoring counts omote dora only** (`getDoraHan` + `kyoku.doraIndicatorTileIds`).
- **Rule:** When winner is in riichi (`isPlayerInRiichi`), add ura indicators (and kan ura if modeled) to dora han; keep red/5 counts via existing `getDoraTileIdForIndicator`.

### 4. Fu / pinfu refinement

- `get-fu-for-standard-interpretation.ts` documents **ryanmen assumed**; pinfu yaku does not require true ryanmen yet (`is-standard-pinfu-shape-for-interpretation.ts`).
- Add **wait metadata** on standard interpretation (or fu helper) so pinfu + fu penalties for kanchan/penchan/tanki apply correctly.
- **Kokushi fu:** nominal 30 when yakuman — real fu only if aotenjou-style ruleset added later (comment in `get-best-winning-agari-outcome.ts`).

### 5. Exhaustive draw (ryuukyoku)

- Types exist: `ExhaustiveDrawDeclarationMode`, `ExhaustiveDrawDeclarationStatus`, `KyokuTurnPhase.ExhaustiveDraw`.
- **Replay:** `endExhaustive` emits **zero deltas** and **empty `tenpaiSeats`** (`draw-discard-replay.ts`).
- Implement: live-tile exhaustion → tenpai detection, noten payments (uma), honba stick, optional manual declaration mode vs automatic.

### 6. Open riichi product rules

- Declaration kinds: `open_riichi`, `double_open_riichi` set in `getPlayerRiichiDeclarationForDeclare` when not menzen.
- **Missing:** reveal concealed hand to opponents (snapshot per-viewer), stricter legality, `open_riichi_ron` scoring, ippatsu interaction with open calls (ippatsu void on any call is already global).

### 7. Yaku exclusion gaps

Consider adding to `YAKU_EXCLUSION_RULES`:

- `daburi_riichi` present → remove plain `riichi` (if both ever appear).
- `double_open_riichi` → remove `open_riichi`.
- Yakuhai stacking policy (one `sangen` line vs per-dragon) — confirm against legacy paifu-plus.

### 8. Yakuman doubles (explicitly out of scope)

Per `yaku-romanized-wire-names.mdc`: no double-yakuman stacks for single composite patterns (e.g. suuankou tanki, junsei chuuren). Distinct yakuman lines may still stack.

### 9. Sanma / other rulesets

- `SANMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK` documented, not implemented.
- New ruleset id + wall policy when product needs three-player.

### 10. Cleanup / tech debt

- Remove or narrow **`createAgariYakuContext`** (tests only) → prefer `createAgariYakuContextFromKyoku`.
- Deprecate **`draw-discard-fixed-win-scoring.ts`** if nothing imports it.
- **`isStandardAgari`** name is historical — it means “any winning interpretation exists.”

---

## Suggested implementation slices (for tickets)

1. **Riichi declare + discard + sticks + legality** (replay, match engine, snapshot legal actions, tests).
2. **`AgariWinSituation` + chankan / rinshan / haitei / houtei** checkers + definitions + win-replay hooks.
3. **Ura dora han** for riichi wins + tests with fixed indicator fixtures.
4. **Wait-aware fu + pinfu** (interpretation metadata).
5. **Exhaustive draw scoring** (tenpai seats, payments).
6. **Open riichi visibility + deal-in line** (protocol snapshot fields if needed).

---

## Tests to extend

| Area | Existing | Add |
|------|----------|-----|
| Riichi | `draw-discard-riichi-replay.test.ts` | Full declare+discard replay, sticks, illegal declare |
| Yaku | `agari-yaku-checkers.test.ts`, `yaku-exclusions.test.ts` | Situation yaku, daburi/open exclusions |
| Scoring | `best-interpretation-scoring.test.ts` | Ura dora, riichi stick transfer on win |
| Wall | `riichi-dead-wall.test.ts` | (mostly covered) |
| Win | `draw-discard-win.test.ts` | Yakuman + riichi/ippatsu lines, chankan path |

Run targeted: `npm test -w @paifu/rulesets -- <file>`. Before push: **`npm run check:static`**.

---

## Reference map

```
packages/game-protocol/src/yaku.ts              # Wire Yaku enum
packages/game-protocol/src/player-riichi-declaration.ts
packages/riichi-core/src/is-player-menzen.ts
packages/riichi-core/src/is-ippatsu-live-for-original-seat.ts
packages/rulesets/src/draw-discard/draw-discard-agari-yaku-definitions.ts
packages/rulesets/src/draw-discard/scoring/get-best-winning-agari-outcome.ts
packages/rulesets/src/draw-discard/draw-discard-riichi-replay.ts
packages/rulesets/src/draw-discard/draw-discard-replay.ts
packages/rulesets/src/draw-discard/draw-discard-win-replay.ts
```

**Rules:** `yaku-romanized-wire-names.mdc`, `no-string-unions.mdc` (no `Pick<T, 'a' | 'b'>`), `original-seat-not-numeric-index.mdc`, `no-numeric-tile-id-index-in-match.mdc`.

---

## Prompt for the next agent

> Continue draw-discard riichi on `master`: implement **§1 riichi declare+discard+sticks** first, then **§2 situation yaku** and **§3 ura dora**. Follow `DRAW_DISCARD_RIICHI_HANDOFF.md`, workspace rules, and `npm run check:static` before commit. Reference `apps/paifu-plus` for rule intent only; match stack uses `TileId` and `OriginalSeat`.
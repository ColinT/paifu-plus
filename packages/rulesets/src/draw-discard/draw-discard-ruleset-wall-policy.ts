import { MeldKind } from '@paifu/game-protocol';
import { MatchWallPolicyKind } from '@paifu/riichi-core';

export function isStandardRiichiKanDoraIndicatorRevealedForKan(kanMeldKind: MeldKind): boolean {
  return (
    kanMeldKind === MeldKind.Ankan ||
    kanMeldKind === MeldKind.Daiminkan ||
    kanMeldKind === MeldKind.Kakan
  );
}

export const DRAW_DISCARD_DEMO_WALL_POLICY = MatchWallPolicyKind.RiichiFourteenTileDeadWall;

export const NARROW_KAN_TEST_WALL_POLICY = MatchWallPolicyKind.NoDeadWall;

import { GameActionKind } from '@paifu/game-protocol';
import { OpenCallTilePlacementMode, type MatchOpenCallPolicy } from '@paifu/riichi-core';

/** Standard open-call priority for ladder yonma: pon over chi (ron inserted later). */
export const LADDER_YONMA_OPEN_CALL_POLICY: MatchOpenCallPolicy = {
  callKindPriorityHighestFirst: [GameActionKind.Pon, GameActionKind.Chi],
  tilePlacementMode: OpenCallTilePlacementMode.SeatRelationRotated,
};

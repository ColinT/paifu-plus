import { GameActionKind } from '@paifu/game-protocol';
import { OpenCallTilePlacementMode, type MatchOpenCallPolicy } from '@paifu/riichi-core';

/** Standard open-call priority for ladder yonma: ron, then daiminkan, pon, chi. */
export const LADDER_YONMA_OPEN_CALL_POLICY: MatchOpenCallPolicy = {
  callKindPriorityHighestFirst: [
    GameActionKind.Ron,
    GameActionKind.Daiminkan,
    GameActionKind.Pon,
    GameActionKind.Chi,
  ],
  tilePlacementMode: OpenCallTilePlacementMode.SeatRelationRotated,
};

import { ChiitoitsuMode, type ChiitoitsuModeId } from '@paifu/riichi-core';

export type DrawDiscardChiitoitsuPolicy = {
  readonly isChiitoitsuYakuAllowedForMode: (chiitoitsuMode: ChiitoitsuModeId) => boolean;
};

export const DRAW_DISCARD_DEMO_CHIITOITSU_POLICY: DrawDiscardChiitoitsuPolicy = {
  isChiitoitsuYakuAllowedForMode(chiitoitsuMode) {
    return chiitoitsuMode === ChiitoitsuMode.Standard;
  },
};

import type { TileId } from '@paifu/game-protocol';

export enum TableActionButtonPresentationKind {
  Text = 'text',
  Pass = 'pass',
  MeldPreview = 'meld_preview',
}

export enum TableMeldPreviewSlotKind {
  Single = 'single',
  CalledWithAdded = 'called_with_added',
}

export type TableMeldPreviewTileViewModel = {
  readonly tileId: TileId | null;
  readonly isCalledTile: boolean;
};

export type TableMeldPreviewSlotViewModel =
  | {
      readonly kind: TableMeldPreviewSlotKind.Single;
      readonly tile: TableMeldPreviewTileViewModel;
    }
  | {
      readonly kind: TableMeldPreviewSlotKind.CalledWithAdded;
      readonly calledTile: TableMeldPreviewTileViewModel;
      readonly addedTile: TableMeldPreviewTileViewModel;
    };

export type TableActionButtonViewModel =
  | {
      readonly presentationKind: TableActionButtonPresentationKind.Text;
      readonly wireIndex: number;
      readonly label: string;
    }
  | {
      readonly presentationKind: TableActionButtonPresentationKind.Pass;
      readonly wireIndex: number;
    }
  | {
      readonly presentationKind: TableActionButtonPresentationKind.MeldPreview;
      readonly wireIndex: number;
      readonly meldPreviewSlots: readonly TableMeldPreviewSlotViewModel[];
    };

export type TableActionBarViewModel = {
  readonly buttons: readonly TableActionButtonViewModel[];
};

export type TableActionScreenViewModel = {
  readonly isRiichiToggleShown: boolean;
  readonly riichiToggleLabel: string;
  readonly bars: readonly TableActionBarViewModel[];
};

export enum TableHandEndOverlayKind {
  Hidden = 'hidden',
  Shown = 'shown',
}

export enum TableHandEndOverlayStepPresentationKind {
  Scoring = 'scoring',
  Settlement = 'settlement',
}

export enum TableHandEndWinHandSegmentKind {
  Concealed = 'concealed',
  OpenMeld = 'open_meld',
  WinningTile = 'winning_tile',
}

export type TableHandEndWinHandSegmentViewModel =
  | {
      readonly kind: TableHandEndWinHandSegmentKind.Concealed;
      readonly tileIds: readonly TileId[];
    }
  | {
      readonly kind: TableHandEndWinHandSegmentKind.OpenMeld;
      readonly meldPreviewSlots: readonly TableMeldPreviewSlotViewModel[];
    }
  | {
      readonly kind: TableHandEndWinHandSegmentKind.WinningTile;
      readonly tileId: TileId;
    };

export type TableHandEndScoringStepViewModel = {
  readonly summaryLines: readonly string[];
  readonly winHandSegments: readonly TableHandEndWinHandSegmentViewModel[];
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly uraIndicatorTileIds: readonly TileId[];
  readonly yakuLines: readonly string[];
};

export type TableHandEndPaymentRowViewModel = {
  readonly kindLabel: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly pointsLabel: string;
};

export type TableHandEndNetRowViewModel = {
  readonly nameLabel: string;
  readonly beforeLabel: string;
  readonly deltaLabel: string;
  readonly afterLabel: string;
  readonly isDeltaPositive: boolean;
  readonly isDeltaNegative: boolean;
};

export type TableHandEndSettlementStepViewModel = {
  readonly paymentRows: readonly TableHandEndPaymentRowViewModel[];
  readonly netRows: readonly TableHandEndNetRowViewModel[];
};

export type TableHandEndOverlayViewModel =
  | { readonly kind: TableHandEndOverlayKind.Hidden }
  | {
      readonly kind: TableHandEndOverlayKind.Shown;
      readonly title: string;
      readonly stepLabel?: string;
      readonly stepPresentation: TableHandEndOverlayStepPresentationKind;
      readonly scoringStep?: TableHandEndScoringStepViewModel;
      readonly settlementStep?: TableHandEndSettlementStepViewModel;
      readonly ryuukyokuSummaryLines?: readonly string[];
      readonly advanceButtonLabel: string;
      readonly isAdvanceButtonShown: boolean;
      readonly waitingMessage?: string;
    };

export type TableOverlayViewModel = {
  readonly actions: TableActionScreenViewModel;
  readonly handEnd: TableHandEndOverlayViewModel;
};

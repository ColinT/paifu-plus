import {
  GameActionKind,
  KyokuTurnPhase,
  type GameAction,
  type MatchSnapshotHandShown,
} from '@paifu/game-protocol';
import {
  TableActionButtonPresentationKind,
  type TableActionBarViewModel,
  type TableActionButtonViewModel,
  type TableActionScreenViewModel,
} from '@paifu/playcanvas-table';
import { getMeldPreviewSlotsForGameActionMeldTiles } from './meld-preview-slot.js';
import { mapMeldPreviewSlotsToTableViewModel } from './map-meld-preview-slot-to-table-view-model.js';
import { getGameActionButtonLabel } from './get-game-action-button-label.js';

function isMeldFormingActionForTableBar(action: GameAction): action is Extract<
  GameAction,
  {
    kind:
      | GameActionKind.Pon
      | GameActionKind.Chi
      | GameActionKind.Ankan
      | GameActionKind.Daiminkan
      | GameActionKind.Kakan;
  }
> {
  return (
    action.kind === GameActionKind.Pon ||
    action.kind === GameActionKind.Chi ||
    action.kind === GameActionKind.Ankan ||
    action.kind === GameActionKind.Daiminkan ||
    action.kind === GameActionKind.Kakan
  );
}

function mapActionToButtonViewModel(
  action: GameAction,
  wireIndex: number,
): TableActionButtonViewModel {
  if (action.kind === GameActionKind.Pass) {
    return {
      presentationKind: TableActionButtonPresentationKind.Pass,
      wireIndex,
    };
  }
  if (isMeldFormingActionForTableBar(action)) {
    return {
      presentationKind: TableActionButtonPresentationKind.MeldPreview,
      wireIndex,
      meldPreviewSlots: mapMeldPreviewSlotsToTableViewModel(
        getMeldPreviewSlotsForGameActionMeldTiles(action.tiles),
      ),
    };
  }
  return {
    presentationKind: TableActionButtonPresentationKind.Text,
    wireIndex,
    label: getGameActionButtonLabel(action),
  };
}

function createBarFromActions(
  actions: readonly GameAction[],
  wireIndexStart: number,
): { readonly bar: TableActionBarViewModel; readonly nextWireIndex: number } {
  return {
    bar: {
      buttons: actions.map((action, index) =>
        mapActionToButtonViewModel(action, wireIndexStart + index),
      ),
    },
    nextWireIndex: wireIndexStart + actions.length,
  };
}

export function buildTableActionViewModel(options: {
  readonly matchHand: MatchSnapshotHandShown | undefined;
  readonly isRiichiArmed: boolean;
}): { readonly viewModel: TableActionScreenViewModel; readonly uiActions: readonly GameAction[] } {
  const matchHand = options.matchHand;
  if (matchHand === undefined) {
    return {
      viewModel: {
        isRiichiToggleShown: false,
        riichiToggleLabel: 'Riichi',
        bars: [],
      },
      uiActions: [],
    };
  }

  const uiActions: GameAction[] = [];
  const bars: TableActionBarViewModel[] = [];
  let wireIndex = 0;

  const isSelfDiscardTurn =
    matchHand.kyoku.phase === KyokuTurnPhase.Discard &&
    matchHand.kyoku.turnOriginalSeat === matchHand.selfOriginalSeat;

  const isRiichiDeclarationOffered =
    isSelfDiscardTurn &&
    matchHand.legalActions.some((action) => action.kind === GameActionKind.Riichi);

  if (isSelfDiscardTurn) {
    const tsumoAction = matchHand.legalActions.find(
      (action) => action.kind === GameActionKind.Tsumo,
    );
    if (tsumoAction !== undefined) {
      uiActions.push(tsumoAction);
      const barResult = createBarFromActions([tsumoAction], wireIndex);
      bars.push(barResult.bar);
      wireIndex = barResult.nextWireIndex;
    }

    const selfKanActions = matchHand.legalActions.filter(
      (action) => action.kind === GameActionKind.Ankan || action.kind === GameActionKind.Kakan,
    );
    if (selfKanActions.length > 0) {
      for (const action of selfKanActions) {
        uiActions.push(action);
      }
      const barResult = createBarFromActions(selfKanActions, wireIndex);
      bars.push(barResult.bar);
      wireIndex = barResult.nextWireIndex;
    }
  }

  if (matchHand.kyoku.phase === KyokuTurnPhase.ClaimWindow) {
    const claimActions = matchHand.legalActions.filter(
      (action) =>
        action.kind === GameActionKind.Pass ||
        action.kind === GameActionKind.Ron ||
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi ||
        action.kind === GameActionKind.Daiminkan,
    );
    const isSomeRealCallOption = claimActions.some(
      (action) =>
        action.kind === GameActionKind.Ron ||
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi ||
        action.kind === GameActionKind.Daiminkan,
    );
    if (isSomeRealCallOption) {
      for (const action of claimActions) {
        uiActions.push(action);
      }
      const barResult = createBarFromActions(claimActions, wireIndex);
      bars.push(barResult.bar);
      wireIndex = barResult.nextWireIndex;
    }
  }

  return {
    viewModel: {
      isRiichiToggleShown: isRiichiDeclarationOffered,
      riichiToggleLabel: options.isRiichiArmed ? 'Cancel riichi' : 'Riichi',
      bars,
    },
    uiActions,
  };
}

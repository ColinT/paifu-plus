import {
  ConcealedTileVisibility,
  MeldedTileOrigin,
  MeldKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  getTileDisplayLabel,
  type Meld,
  type MatchSnapshot,
  type OriginalSeat,
} from '@paifu/game-protocol';

/** The tile id for one meld tile's display, or `?` while hidden to this viewer. */
function getMeldedTileDisplayLabel(meldedTile: Meld['tiles'][number]): string {
  if (meldedTile.origin === MeldedTileOrigin.FromDiscard) {
    return getTileDisplayLabel(meldedTile.tile);
  }
  if (meldedTile.tile.kind === ConcealedTileVisibility.Hidden) {
    return '?';
  }
  return getTileDisplayLabel(meldedTile.tile.tile);
}

/** One row in the open call log debug panel. */
export type OpenCallLogEntry = {
  readonly key: string;
  readonly seat: OriginalSeat;
  readonly kind: MeldKind;
  readonly tilesLabel: string;
  readonly calledTileLabel: string;
  readonly fromSeat: OriginalSeat | undefined;
};

function getOpenCallLogEntryForMeld(
  seat: OriginalSeat,
  meld: Meld,
  meldIndex: number,
): OpenCallLogEntry {
  const tilesLabel = meld.tiles
    .map((meldedTile) => getMeldedTileDisplayLabel(meldedTile))
    .join(' ');
  const calledTile = meld.tiles.find(
    (meldedTile) => meldedTile.origin === MeldedTileOrigin.FromDiscard,
  );
  const calledTileLabel = calledTile !== undefined ? getTileDisplayLabel(calledTile.tile) : '—';
  const fromSeat =
    calledTile !== undefined ? ORIGINAL_SEATS_COMPASS_ORDER[calledTile.fromSeat] : undefined;
  return {
    key: `${seat}-${meldIndex}-${meld.kind}`,
    seat,
    kind: meld.kind,
    tilesLabel,
    calledTileLabel,
    fromSeat,
  };
}

/** Flattens every seat's melds from a match snapshot into debug log rows. */
export function getOpenCallLogEntries(snapshot: MatchSnapshot): readonly OpenCallLogEntry[] {
  const entries: OpenCallLogEntry[] = [];
  for (const seatState of snapshot.seats) {
    if (!seatState.occupied) {
      continue;
    }
    seatState.player.melds.forEach((meld, meldIndex) => {
      entries.push(getOpenCallLogEntryForMeld(seatState.player.originalSeat, meld, meldIndex));
    });
  }
  return entries;
}

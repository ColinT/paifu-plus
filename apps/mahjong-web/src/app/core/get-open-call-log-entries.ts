import {
  MeldKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  getTileDisplayLabel,
  type Meld,
  type MatchSnapshot,
  type OriginalSeat,
} from '@paifu/game-protocol';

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
  const tilesLabel = meld.tiles.map((tileId) => getTileDisplayLabel(tileId)).join(' ');
  const isOpenMeld = meld.kind !== MeldKind.Ankan;
  const calledTileLabel = isOpenMeld
    ? `${getTileDisplayLabel(meld.tiles[meld.calledTileIndex]!)} (index ${meld.calledTileIndex})`
    : '—';
  const fromSeat = isOpenMeld ? ORIGINAL_SEATS_COMPASS_ORDER[meld.fromSeat] : undefined;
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

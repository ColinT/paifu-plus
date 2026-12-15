import {
  ConcealedTileVisibility,
  MeldedTileOrigin,
  MeldKind,
  type ConcealedTileWire,
  type Meld,
  type MeldedTile,
  type Player,
} from '@paifu/game-protocol';
import {
  TableOpenMeldTileOrientation,
  type TableOpenMeld,
  type TableOpenMeldTile,
} from '@paifu/playcanvas-table';
import { OpenCallTilePlacementMode } from '@paifu/rulesets';

function getTableOpenMeldTileOrientation(
  isFromDiscard: boolean,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeldTileOrientation {
  if (tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated && isFromDiscard) {
    return TableOpenMeldTileOrientation.CalledInPlane;
  }
  return TableOpenMeldTileOrientation.FaceUp;
}

/**
 * A meld can't be shown on the table at all if any of its tiles are wire-hidden to this
 * viewer — `mapWireMeldToTableOpenMeld` checks this once, up front, so every per-kind mapper
 * below can assume every tile it sees is `Shown` and never needs its own hidden-tile fallback.
 */
function hasHiddenMeldedTile(meld: Meld): boolean {
  return meld.tiles.some(
    (meldedTile) =>
      meldedTile.origin !== MeldedTileOrigin.FromDiscard &&
      meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden,
  );
}

function getTableOpenMeldTileForMeldedTile(
  meldedTile: MeldedTile,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeldTile {
  if (meldedTile.origin === MeldedTileOrigin.FromDiscard) {
    const tileId = meldedTile.tileId;
    return {
      tileId,
      orientation: getTableOpenMeldTileOrientation(true, tilePlacementMode),
      isTsumogiri: meldedTile.isTsumogiri,
      isFaceDown: false,
      isStackedOnCalledTile: false,
    };
  }
  if (meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
    throw new Error(
      'melded tile must be shown; mapWireMeldToTableOpenMeld should have rejected this meld',
    );
  }
  const tileId = meldedTile.concealedTile.tileId;
  return {
    tileId,
    orientation: getTableOpenMeldTileOrientation(false, tilePlacementMode),
    isTsumogiri: false,
    isFaceDown: false,
    isStackedOnCalledTile: false,
  };
}

/**
 * Ankan's two outer tiles are conventionally shown face-down, rotated sideways, regardless of the
 * ruleset's open-call tile-placement mode — there is no called tile to key off of (ankan is
 * self-declared from the concealed hand), this is a fixed concealed-kan convention. The caller
 * has already narrowed to `FromHand` and `Shown` (ankan is always 4×from-hand; a wire-hidden tile
 * drops the whole meld before calling this), per `narrow-parameter-types.mdc`.
 */
function getTableOpenMeldTileForAnkanTile(
  meldedTile: {
    readonly origin: MeldedTileOrigin.FromHand;
    readonly concealedTile: Extract<ConcealedTileWire, { kind: ConcealedTileVisibility.Shown }>;
  },
  tileIndex: number,
): TableOpenMeldTile {
  const isOuterTile = tileIndex === 0 || tileIndex === 3;
  return {
    tileId: meldedTile.concealedTile.tileId,
    orientation: isOuterTile
      ? TableOpenMeldTileOrientation.CalledInPlane
      : TableOpenMeldTileOrientation.FaceUp,
    isTsumogiri: false,
    isFaceDown: isOuterTile,
    isStackedOnCalledTile: false,
  };
}

/**
 * Chi/Pon/Daiminkan all map one-tile-at-a-time the same way. By the time this is called,
 * `mapWireMeldToTableOpenMeld` has already validated there's no hidden tile, and the wire parser
 * has already validated this kind's tile count and origin composition (see `parse-player.ts`'s
 * `validateMeldedTileOriginCounts`) — this never needs to re-check either.
 */
function mapChiPonOrDaiminkanMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld {
  const tiles = meld.tiles.map((meldedTile) =>
    getTableOpenMeldTileForMeldedTile(meldedTile, tilePlacementMode),
  );
  return { kind: meld.kind, tiles };
}

/**
 * By the time this is called, `mapWireMeldToTableOpenMeld` has already validated there's no
 * hidden tile, and the wire parser has already validated that an ankan meld has exactly 4
 * from-hand tiles (see `parse-player.ts`'s `validateMeldedTileOriginCounts`) — a tile with any
 * other origin here means that validation is broken, not a valid state for this function to
 * handle gracefully.
 */
function mapAnkanMeldToTableOpenMeld(meld: Meld): TableOpenMeld {
  const tiles: TableOpenMeldTile[] = [];
  for (let tileIndex = 0; tileIndex < meld.tiles.length; tileIndex += 1) {
    const meldedTile = meld.tiles[tileIndex]!;
    if (meldedTile.origin !== MeldedTileOrigin.FromHand) {
      throw new Error(
        'ankan meld tile must be from hand; the wire parser should have rejected this',
      );
    }
    if (meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
      throw new Error(
        'ankan meld tile must be shown; mapWireMeldToTableOpenMeld should have rejected this meld',
      );
    }
    tiles.push(
      getTableOpenMeldTileForAnkanTile(
        { origin: meldedTile.origin, concealedTile: meldedTile.concealedTile },
        tileIndex,
      ),
    );
  }
  return { kind: meld.kind, tiles };
}

/**
 * Kakan's first 3 tiles are the frozen original pon (2×from-hand + 1×from-discard, in whatever
 * order the ruleset placed them); the 4th is the later-added tile, rendered stacked above the
 * called tile from that embedded pon instead of taking its own row slot. By the time this is
 * called, `mapWireMeldToTableOpenMeld` has already validated there's no hidden tile, and the wire
 * parser has already validated this exact composition (see `parse-player.ts`'s
 * `validateMeldedTileOriginCounts`) — a mismatch here means that validation is broken, not a
 * valid state for this function to handle gracefully.
 */
function mapKakanMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld {
  const calledIndex = meld.tiles
    .slice(0, 3)
    .findIndex((meldedTile) => meldedTile.origin === MeldedTileOrigin.FromDiscard);
  if (calledIndex < 0) {
    throw new Error(
      'kakan meld must have exactly one from-discard tile among its first 3; the wire parser should have rejected this',
    );
  }
  const ponTiles = meld.tiles
    .slice(0, 3)
    .map((meldedTile) => getTableOpenMeldTileForMeldedTile(meldedTile, tilePlacementMode));
  const addedMeldedTile = meld.tiles[3]!;
  if (addedMeldedTile.origin !== MeldedTileOrigin.Added) {
    throw new Error(
      "kakan meld's 4th tile must be added; the wire parser should have rejected this",
    );
  }
  if (addedMeldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
    throw new Error(
      "kakan meld's 4th tile must be shown; mapWireMeldToTableOpenMeld should have rejected this meld",
    );
  }
  const calledTile = ponTiles[calledIndex]!;
  const addedTile: TableOpenMeldTile = {
    tileId: addedMeldedTile.concealedTile.tileId,
    orientation: calledTile.orientation,
    isTsumogiri: false,
    isFaceDown: false,
    isStackedOnCalledTile: true,
  };
  return { kind: meld.kind, tiles: [...ponTiles, addedTile] };
}

/** `null` when any of this meld's tiles are wire-hidden to this viewer — not representable on the table. */
function mapWireMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld | null {
  if (hasHiddenMeldedTile(meld)) {
    return null;
  }
  switch (meld.kind) {
    case MeldKind.Chi:
    case MeldKind.Pon:
    case MeldKind.Daiminkan:
      return mapChiPonOrDaiminkanMeldToTableOpenMeld(meld, tilePlacementMode);
    case MeldKind.Ankan:
      return mapAnkanMeldToTableOpenMeld(meld);
    case MeldKind.Kakan:
      return mapKakanMeldToTableOpenMeld(meld, tilePlacementMode);
    default: {
      const _exhaustive: never = meld.kind;
      throw new Error(`unknown meld kind ${String(_exhaustive)}`);
    }
  }
}

export function mapPlayerOpenMeldsForTable(
  player: Player,
  tilePlacementMode: OpenCallTilePlacementMode,
): readonly TableOpenMeld[] {
  const melds: TableOpenMeld[] = [];
  for (const wireMeld of player.melds) {
    const tableMeld = mapWireMeldToTableOpenMeld(wireMeld, tilePlacementMode);
    if (tableMeld !== null) {
      melds.push(tableMeld);
    }
  }
  return melds;
}

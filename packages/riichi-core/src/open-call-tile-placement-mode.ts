/**
 * Ruleset-owned decision for how an open-call meld lays out its called tile. Some rulesets rotate
 * the called tile and position it by the discarder's seat relation to the caller (the common
 * riichi convention); others neither rotate nor special-case its position in the meld.
 */
export enum OpenCallTilePlacementMode {
  /** Called tile is rotated and placed by seat relation — see {@link getOpenCallSeatRelation}. */
  SeatRelationRotated = 'seat_relation_rotated',
  /** Called tile is laid out like any other meld tile, in natural rank order. */
  Unrotated = 'unrotated',
}

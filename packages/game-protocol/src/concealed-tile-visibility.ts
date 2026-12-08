/** Per-viewer visibility of one concealed hand slot (washizu and standard riichi). */
export enum ConcealedTileVisibility {
  /** Face-down to this client; no tile id on the wire. */
  Hidden = 'hidden',
  /** Revealed to this client. */
  Shown = 'shown',
}

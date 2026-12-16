import { Entity, Vec3 } from 'playcanvas';
import type { PlayCanvasApplicationUpdateObservable } from './playcanvas-application-update-observable.js';

/**
 * Animates a tile 3D entity's local position from an origin to wherever it was already placed
 * this update, instead of snapping there instantly — used for drawn tiles flying in from the wall
 * and discarded tiles flying out from the hand into the pond.
 */
export type TileMoveAnimator = {
  /**
   * Call *after* setting `entity`'s final local position/rotation for this update. Jumps the
   * entity back to `fromLocalPosition` and eases it toward the position it already has.
   */
  readonly animateEntityIn: (
    entity: Entity,
    fromLocalPosition: Vec3,
    durationSeconds: number,
  ) => void;
  /** Ease from the entity's current local position to `toLocalPosition`. */
  readonly animateEntityTo: (
    entity: Entity,
    toLocalPosition: Vec3,
    durationSeconds: number,
  ) => void;
  readonly destroy: () => void;
};

type InFlightTileMove = {
  readonly entity: Entity;
  readonly fromLocalPosition: Vec3;
  readonly toLocalPosition: Vec3;
  readonly durationSeconds: number;
  elapsedSeconds: number;
};

const EASE_OUT_CUBIC_EXPONENT = 3;

function getEaseOutCubicProgress(linearProgress: number): number {
  return 1 - (1 - linearProgress) ** EASE_OUT_CUBIC_EXPONENT;
}

function lerp(fromValue: number, toValue: number, progress: number): number {
  return fromValue + (toValue - fromValue) * progress;
}

export function createTileMoveAnimator(
  applicationUpdate: PlayCanvasApplicationUpdateObservable,
): TileMoveAnimator {
  const inFlightMoves: InFlightTileMove[] = [];

  function enqueueMove(
    entity: Entity,
    fromLocalPosition: Vec3,
    toLocalPosition: Vec3,
    durationSeconds: number,
  ): void {
    const move: InFlightTileMove = {
      entity,
      fromLocalPosition: fromLocalPosition.clone(),
      toLocalPosition: toLocalPosition.clone(),
      durationSeconds,
      elapsedSeconds: 0,
    };
    const existingIndex = inFlightMoves.findIndex((candidate) => candidate.entity === entity);
    if (existingIndex >= 0) {
      inFlightMoves[existingIndex] = move;
    } else {
      inFlightMoves.push(move);
    }
  }

  function animateEntityIn(entity: Entity, fromLocalPosition: Vec3, durationSeconds: number): void {
    const toLocalPosition = entity.getLocalPosition().clone();
    entity.setLocalPosition(fromLocalPosition);
    enqueueMove(entity, fromLocalPosition, toLocalPosition, durationSeconds);
  }

  function animateEntityTo(entity: Entity, toLocalPosition: Vec3, durationSeconds: number): void {
    const fromLocalPosition = entity.getLocalPosition().clone();
    enqueueMove(entity, fromLocalPosition, toLocalPosition, durationSeconds);
  }

  function updateInFlightMoves(deltaTimeSeconds: number): void {
    for (let index = inFlightMoves.length - 1; index >= 0; index -= 1) {
      const move = inFlightMoves[index]!;
      move.elapsedSeconds += deltaTimeSeconds;
      const linearProgress = Math.min(1, move.elapsedSeconds / move.durationSeconds);
      const easedProgress = getEaseOutCubicProgress(linearProgress);
      move.entity.setLocalPosition(
        lerp(move.fromLocalPosition.x, move.toLocalPosition.x, easedProgress),
        lerp(move.fromLocalPosition.y, move.toLocalPosition.y, easedProgress),
        lerp(move.fromLocalPosition.z, move.toLocalPosition.z, easedProgress),
      );
      if (linearProgress >= 1) {
        inFlightMoves.splice(index, 1);
      }
    }
  }

  const applicationUpdateSubscription = applicationUpdate.subscribe(updateInFlightMoves);

  return {
    animateEntityIn,
    animateEntityTo,
    destroy: () => {
      applicationUpdateSubscription.unsubscribe();
      inFlightMoves.length = 0;
    },
  };
}

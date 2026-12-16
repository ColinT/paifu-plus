import type { AppBase } from 'playcanvas';
import {
  defer,
  EmptyError,
  filter,
  firstValueFrom,
  type Observable,
  Subject,
  take,
  takeUntil,
} from 'rxjs';
import { PlayCanvasApplicationEventName } from './playcanvas-application-event-name.js';
import type {
  PlayCanvasApplicationUpdateListener,
  PlayCanvasApplicationUpdateSubscription,
} from './playcanvas-application-update-observable.js';

export type AnimationClockTick = {
  readonly nowSeconds: number;
  readonly deltaTimeSeconds: number;
};

export class AnimationScheduleCancelledError extends Error {
  constructor() {
    super('Animation schedule cancelled');
    this.name = 'AnimationScheduleCancelledError';
  }
}

export function isAnimationScheduleCancelledError(
  error: unknown,
): error is AnimationScheduleCancelledError {
  return error instanceof AnimationScheduleCancelledError;
}

export type AnimationClock = {
  readonly animationClock$: Observable<AnimationClockTick>;
  readonly getAnimationNowSeconds: () => number;
  readonly subscribeFrame: (
    listener: PlayCanvasApplicationUpdateListener,
  ) => PlayCanvasApplicationUpdateSubscription;
  readonly destroy: () => void;
};

export function createAnimationClock(app: AppBase): AnimationClock {
  let nowSeconds = 0;
  const tickSubject = new Subject<AnimationClockTick>();

  function onUpdate(deltaTimeSeconds: number): void {
    nowSeconds += deltaTimeSeconds;
    tickSubject.next({ nowSeconds, deltaTimeSeconds });
  }

  app.on(PlayCanvasApplicationEventName.Update, onUpdate);

  return {
    animationClock$: tickSubject.asObservable(),
    getAnimationNowSeconds: () => nowSeconds,
    subscribeFrame(listener) {
      app.on(PlayCanvasApplicationEventName.Update, listener);
      return {
        unsubscribe() {
          app.off(PlayCanvasApplicationEventName.Update, listener);
        },
      };
    },
    destroy() {
      app.off(PlayCanvasApplicationEventName.Update, onUpdate);
      tickSubject.complete();
    },
  };
}

export function getAfterAnimationElapsed$(options: {
  readonly animationClock$: Observable<AnimationClockTick>;
  readonly delaySeconds: number;
  readonly cancel$: Observable<void>;
}): Observable<AnimationClockTick> {
  return defer(() => {
    let originNowSeconds: number | undefined;
    return options.animationClock$.pipe(
      filter((tick) => {
        if (originNowSeconds === undefined) {
          originNowSeconds = tick.nowSeconds;
        }
        return tick.nowSeconds - originNowSeconds >= options.delaySeconds;
      }),
      take(1),
      takeUntil(options.cancel$),
    );
  });
}

export async function afterAnimationElapsed(
  animationClock$: Observable<AnimationClockTick>,
  delaySeconds: number,
  cancel$: Observable<void>,
): Promise<void> {
  try {
    await firstValueFrom(getAfterAnimationElapsed$({ animationClock$, delaySeconds, cancel$ }));
  } catch (error) {
    if (error instanceof EmptyError) {
      throw new AnimationScheduleCancelledError();
    }
    throw error;
  }
}

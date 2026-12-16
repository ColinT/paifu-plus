import { describe, expect, it } from 'vitest';
import { firstValueFrom, Subject } from 'rxjs';
import {
  afterAnimationElapsed,
  AnimationScheduleCancelledError,
  getAfterAnimationElapsed$,
  type AnimationClockTick,
} from '../src/animation-clock.js';

describe('animation-clock scheduling', () => {
  it('emits after delaySeconds from subscribe origin on the clock', async () => {
    const tickSubject = new Subject<AnimationClockTick>();
    const promise = afterAnimationElapsed(
      tickSubject.asObservable(),
      0.35,
      new Subject<void>().asObservable(),
    );
    tickSubject.next({ nowSeconds: 0, deltaTimeSeconds: 0.1 });
    tickSubject.next({ nowSeconds: 0.2, deltaTimeSeconds: 0.1 });
    tickSubject.next({ nowSeconds: 0.36, deltaTimeSeconds: 0.16 });
    await expect(promise).resolves.toBeUndefined();
  });

  it('rejects with AnimationScheduleCancelledError when cancel fires first', async () => {
    const tickSubject = new Subject<AnimationClockTick>();
    const cancelSubject = new Subject<void>();
    const promise = afterAnimationElapsed(
      tickSubject.asObservable(),
      1,
      cancelSubject.asObservable(),
    );
    cancelSubject.next();
    await expect(promise).rejects.toBeInstanceOf(AnimationScheduleCancelledError);
  });

  it('getAfterAnimationElapsed$ uses origin from first tick after subscribe', async () => {
    const tickSubject = new Subject<AnimationClockTick>();
    const elapsedPromise = firstValueFrom(
      getAfterAnimationElapsed$({
        animationClock$: tickSubject.asObservable(),
        delaySeconds: 0.5,
        cancel$: new Subject<void>().asObservable(),
      }),
    );
    tickSubject.next({ nowSeconds: 10, deltaTimeSeconds: 0 });
    tickSubject.next({ nowSeconds: 10.2, deltaTimeSeconds: 0.2 });
    tickSubject.next({ nowSeconds: 10.51, deltaTimeSeconds: 0.31 });
    const tick = await elapsedPromise;
    expect(tick.nowSeconds).toBe(10.51);
  });
});

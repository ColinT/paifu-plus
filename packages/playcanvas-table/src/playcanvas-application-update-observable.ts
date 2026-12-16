import type { AppBase } from 'playcanvas';
import { PlayCanvasApplicationEventName } from './playcanvas-application-event-name.js';

export type PlayCanvasApplicationUpdateListener = (deltaTimeSeconds: number) => void;

export type PlayCanvasApplicationUpdateSubscription = {
  readonly unsubscribe: () => void;
};

export type PlayCanvasApplicationUpdateObservable = {
  readonly subscribe: (
    listener: PlayCanvasApplicationUpdateListener,
  ) => PlayCanvasApplicationUpdateSubscription;
};

export function createPlayCanvasApplicationUpdateObservable(
  app: AppBase,
): PlayCanvasApplicationUpdateObservable {
  return {
    subscribe(listener) {
      app.on(PlayCanvasApplicationEventName.Update, listener);
      return {
        unsubscribe() {
          app.off(PlayCanvasApplicationEventName.Update, listener);
        },
      };
    },
  };
}

import { DestroyRef, Injectable, inject } from '@angular/core';
import { createHomeBackdropScene, type HomeBackdropSceneHandle } from '@paifu/playcanvas-table';

/** Mounts the home PlayCanvas solid menu backdrop behind the HTML overlay. */
@Injectable()
export class GameHomeBridge {
  private readonly destroyRef = inject(DestroyRef);
  private scene: HomeBackdropSceneHandle | null = null;

  mountHomeCanvas(canvas: HTMLCanvasElement): void {
    this.scene?.destroy();
    this.scene = createHomeBackdropScene(canvas);
    this.destroyRef.onDestroy(() => {
      this.scene?.destroy();
      this.scene = null;
    });
  }
}

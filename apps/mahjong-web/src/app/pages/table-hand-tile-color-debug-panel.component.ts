import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  getHandTileColorTuningControlSpecs,
  getHandTileColorTuningValue,
  HandTileColorTuningGroup,
  HandTileColorTuningKey,
  resetHandTileColorTuning,
  setHandTileColorTuningValue,
  type HandTileColorTuningControlSpec,
} from '@paifu/playcanvas-table';
import { GameTableBridge } from '../core/game-table-bridge.js';

type ColorControlSection = {
  readonly group: HandTileColorTuningGroup;
  readonly title: string;
  readonly specs: readonly HandTileColorTuningControlSpec[];
};

@Component({
  selector: 'app-table-hand-tile-color-debug-panel',
  imports: [FormsModule],
  template: `
    <aside class="hand-tile-color-panel" aria-label="Hand tile color tuning">
      <h2>Hand tile colors</h2>
      @for (section of controlSections; track section.group) {
        <h3>{{ section.title }}</h3>
        @for (spec of section.specs; track spec.key) {
          <label>
            {{ spec.label }}
            <input
              type="range"
              [min]="spec.min"
              [max]="spec.max"
              [step]="spec.step"
              [ngModel]="controlValue(spec.key)"
              (ngModelChange)="onControlChange(spec.key, $event)"
            />
            <input
              type="number"
              [min]="spec.min"
              [max]="spec.max"
              [step]="spec.step"
              [ngModel]="controlValue(spec.key)"
              (ngModelChange)="onControlChange(spec.key, $event)"
            />
          </label>
        }
      }
      <button type="button" (click)="resetColors()">Reset defaults</button>
    </aside>
  `,
  styles: `
    .hand-tile-color-panel {
      position: absolute;
      top: 3rem;
      right: 0.5rem;
      z-index: 20;
      width: min(24rem, 92vw);
      max-height: calc(100vh - 4rem);
      overflow: auto;
      padding: 0.75rem;
      border-radius: 8px;
      background: rgb(18 20 24 / 0.92);
      color: #e8e4dc;
      font-size: 0.8rem;
      line-height: 1.35;
    }
    .hand-tile-color-panel h2 {
      margin: 0 0 0.5rem;
      font-size: 0.95rem;
      font-weight: 600;
    }
    .hand-tile-color-panel h3 {
      margin: 0.75rem 0 0.35rem;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .hand-tile-color-panel label {
      display: block;
      margin-bottom: 0.55rem;
    }
    .hand-tile-color-panel input[type='range'] {
      width: 100%;
      margin: 0.15rem 0;
    }
    .hand-tile-color-panel input[type='number'] {
      width: 100%;
      box-sizing: border-box;
      margin-top: 0.15rem;
      padding: 0.2rem 0.35rem;
      border-radius: 4px;
      border: 1px solid rgb(255 255 255 / 0.15);
      background: rgb(8 10 12 / 0.9);
      color: inherit;
    }
    .hand-tile-color-panel button {
      margin-top: 0.35rem;
    }
  `,
})
export class TableHandTileColorDebugPanelComponent {
  private readonly tableBridge = inject(GameTableBridge);

  readonly controlSections = buildColorControlSections();
  private readonly revision = signal(0);

  controlValue(key: HandTileColorTuningKey): number {
    void this.revision();
    return getHandTileColorTuningValue(key);
  }

  onControlChange(key: HandTileColorTuningKey, value: number): void {
    if (!Number.isFinite(value)) {
      return;
    }
    setHandTileColorTuningValue(key, value);
    this.tableBridge.refreshHandTileMaterials();
    this.revision.update((previous) => previous + 1);
  }

  resetColors(): void {
    resetHandTileColorTuning();
    this.tableBridge.refreshHandTileMaterials();
    this.revision.update((previous) => previous + 1);
  }
}

function buildColorControlSections(): readonly ColorControlSection[] {
  const specs = getHandTileColorTuningControlSpecs();
  const groupTitles: Record<HandTileColorTuningGroup, string> = {
    [HandTileColorTuningGroup.Back]: 'Back (caramel)',
    [HandTileColorTuningGroup.Cream]: 'Cream (ivory)',
    [HandTileColorTuningGroup.Sides]: 'Side bands',
    [HandTileColorTuningGroup.Face]: 'Textured face',
    [HandTileColorTuningGroup.Rendering]: 'Rendering',
  };
  const order = [
    HandTileColorTuningGroup.Back,
    HandTileColorTuningGroup.Cream,
    HandTileColorTuningGroup.Sides,
    HandTileColorTuningGroup.Face,
    HandTileColorTuningGroup.Rendering,
  ];
  return order.map((group) => ({
    group,
    title: groupTitles[group],
    specs: specs.filter((spec) => spec.group === group),
  }));
}

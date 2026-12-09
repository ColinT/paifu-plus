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
      <header class="hand-tile-color-panel-header">
        <h2>Hand tile colors</h2>
        <label class="material-emission-control">
          Material emission
          <input
            type="range"
            [min]="materialEmissionSpec.min"
            [max]="materialEmissionSpec.max"
            [step]="materialEmissionSpec.step"
            [ngModel]="controlValue(materialEmissionKey)"
            (ngModelChange)="onControlChange(materialEmissionKey, $event)"
          />
          <input
            type="number"
            [min]="materialEmissionSpec.min"
            [max]="materialEmissionSpec.max"
            [step]="materialEmissionSpec.step"
            [ngModel]="controlValue(materialEmissionKey)"
            (ngModelChange)="onControlChange(materialEmissionKey, $event)"
          />
        </label>
      </header>
      <div class="hand-tile-color-panel-scroll">
        @for (section of scrollSections; track section.group) {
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
      </div>
      <footer class="hand-tile-color-panel-footer">
        <button type="button" (click)="resetColors()">Reset defaults</button>
      </footer>
    </aside>
  `,
  styles: `
    .hand-tile-color-panel {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      bottom: 0.5rem;
      z-index: 20;
      display: flex;
      flex-direction: column;
      width: min(22rem, 40vw);
      min-width: 14rem;
      overflow: hidden;
      border-radius: 8px;
      background: rgb(18 20 24 / 0.94);
      color: #e8e4dc;
      font-size: 0.8rem;
      line-height: 1.35;
      pointer-events: auto;
    }
    .hand-tile-color-panel-header {
      flex-shrink: 0;
      padding: 0.65rem 0.75rem 0.5rem;
      border-bottom: 1px solid rgb(255 255 255 / 0.1);
    }
    .hand-tile-color-panel-header h2 {
      margin: 0 0 0.5rem;
      font-size: 0.95rem;
      font-weight: 600;
    }
    .material-emission-control {
      display: block;
      margin: 0;
    }
    .hand-tile-color-panel-scroll {
      flex: 1;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      padding: 0.5rem 0.75rem;
      overscroll-behavior: contain;
    }
    .hand-tile-color-panel-footer {
      flex-shrink: 0;
      padding: 0.5rem 0.75rem 0.65rem;
      border-top: 1px solid rgb(255 255 255 / 0.1);
    }
    .hand-tile-color-panel h3 {
      margin: 0.5rem 0 0.35rem;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .hand-tile-color-panel-scroll h3:first-child {
      margin-top: 0;
    }
    .hand-tile-color-panel label {
      display: block;
      margin-bottom: 0.5rem;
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
    .hand-tile-color-panel-footer button {
      width: 100%;
    }
  `,
})
export class TableHandTileColorDebugPanelComponent {
  private readonly tableBridge = inject(GameTableBridge);

  readonly materialEmissionKey = HandTileColorTuningKey.UnlitEmissiveIntensity;
  readonly materialEmissionSpec = getMaterialEmissionControlSpec();
  readonly scrollSections = buildScrollSections();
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

function getMaterialEmissionControlSpec(): HandTileColorTuningControlSpec {
  const materialEmissionSpec = getHandTileColorTuningControlSpecs().find(
    (spec) => spec.key === HandTileColorTuningKey.UnlitEmissiveIntensity,
  );
  if (materialEmissionSpec === undefined) {
    throw new Error('Hand tile color tuning is missing material emission control spec.');
  }
  return materialEmissionSpec;
}

function buildScrollSections(): readonly ColorControlSection[] {
  const specs = getHandTileColorTuningControlSpecs().filter(
    (spec) => spec.key !== HandTileColorTuningKey.UnlitEmissiveIntensity,
  );
  const groupTitles: Record<HandTileColorTuningGroup, string> = {
    [HandTileColorTuningGroup.Back]: 'Back flat cap',
    [HandTileColorTuningGroup.SideCaramel]: 'Side caramel band',
    [HandTileColorTuningGroup.Cream]: 'Face ivory (+Y cap)',
    [HandTileColorTuningGroup.Sides]: 'Side cream band',
    [HandTileColorTuningGroup.Face]: 'Textured face',
    [HandTileColorTuningGroup.Rendering]: 'Rendering',
  };
  const order = [
    HandTileColorTuningGroup.Back,
    HandTileColorTuningGroup.SideCaramel,
    HandTileColorTuningGroup.Cream,
    HandTileColorTuningGroup.Sides,
    HandTileColorTuningGroup.Face,
  ];
  return order
    .map((group) => ({
      group,
      title: groupTitles[group],
      specs: specs.filter((spec) => spec.group === group),
    }))
    .filter((section) => section.specs.length > 0);
}

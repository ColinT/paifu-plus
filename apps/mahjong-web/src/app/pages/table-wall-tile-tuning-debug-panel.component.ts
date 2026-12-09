import { Component, input, output } from '@angular/core';
import {
  WALL_TILE_TUNING_SECTION_TITLE,
  WALL_TILE_TUNING_SLIDER_SECTION_ORDER,
  WALL_TILE_TUNING_SLIDER_SPECS,
  WallTileTuningKey,
  type WallTileTuningValues,
} from '@paifu/playcanvas-table';

@Component({
  selector: 'app-table-wall-tile-tuning-debug-panel',
  template: `
    <aside class="wall-tuning-panel" aria-label="Wall tile material debug">
      <div class="wall-tuning-panel__header">
        <strong>Wall tile tuning</strong>
        <button type="button" (click)="reset.emit()">Reset</button>
      </div>
      @for (section of sliderSections; track section.section) {
        <h3 class="wall-tuning-section-title">{{ section.title }}</h3>
        @for (spec of section.specs; track spec.key) {
          <label class="wall-tuning-row">
            <span class="wall-tuning-row__label">{{ spec.label }}</span>
            <input
              type="range"
              [min]="spec.min"
              [max]="spec.max"
              [step]="spec.step"
              [value]="tuningValues()[spec.key]"
              (input)="onSliderInput(spec.key, $event)"
            />
            <input
              class="wall-tuning-row__number"
              type="number"
              [min]="spec.min"
              [max]="spec.max"
              [step]="spec.step"
              [value]="tuningValues()[spec.key]"
              (input)="onSliderInput(spec.key, $event)"
            />
          </label>
        }
      }
    </aside>
  `,
  styles: `
    .wall-tuning-panel {
      position: absolute;
      top: 0.5rem;
      left: 0.5rem;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      width: min(18rem, calc(100% - 1rem));
      max-height: calc(100% - 1rem);
      padding: 0.5rem 0.65rem;
      overflow: auto;
      border-radius: 0.35rem;
      background: rgb(18 22 28 / 88%);
      color: #e8eaed;
      font-size: 0.75rem;
      pointer-events: auto;
    }

    .wall-tuning-panel__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.15rem;
    }

    .wall-tuning-section-title {
      margin: 0.35rem 0 0;
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      color: #aeb4bd;
    }

    .wall-tuning-section-title:first-of-type {
      margin-top: 0;
    }

    .wall-tuning-panel__header button {
      padding: 0.15rem 0.45rem;
      border: 1px solid #5a6270;
      border-radius: 0.25rem;
      background: #2a3038;
      color: inherit;
      cursor: pointer;
      font: inherit;
    }

    .wall-tuning-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.15rem 0.35rem;
      align-items: center;
    }

    .wall-tuning-row__label {
      grid-column: 1 / -1;
    }

    .wall-tuning-row input[type='range'] {
      width: 100%;
    }

    .wall-tuning-row__number {
      box-sizing: border-box;
      width: 4.25rem;
      padding: 0.1rem 0.25rem;
      border: 1px solid #5a6270;
      border-radius: 0.25rem;
      background: #1e2228;
      color: inherit;
      font: inherit;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
  `,
})
export class TableWallTileTuningDebugPanelComponent {
  readonly tuningValues = input.required<WallTileTuningValues>();
  readonly tuningChange = output<{ key: WallTileTuningKey; value: number }>();
  readonly reset = output<void>();

  readonly sliderSections = WALL_TILE_TUNING_SLIDER_SECTION_ORDER.map((section) => ({
    section,
    title: WALL_TILE_TUNING_SECTION_TITLE[section],
    specs: WALL_TILE_TUNING_SLIDER_SPECS.filter((spec) => spec.section === section),
  }));

  onSliderInput(key: WallTileTuningKey, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    if (target.value.trim() === '') {
      return;
    }
    const value = Number(target.value);
    if (!Number.isFinite(value)) {
      return;
    }
    this.tuningChange.emit({ key, value });
  }
}

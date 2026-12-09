import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  getTableSeatHandTuningSliderSpecs,
  getTableSeatHandTuningSliderValue,
  resetTableSeatHandTuning,
  setTableSeatHandTuningFromSlider,
  TableSeatHandTuningSliderScope,
  type TableSeatHandTuningSliderSpec,
} from '@paifu/playcanvas-table';
import { GameTableBridge } from '../core/game-table-bridge.js';

@Component({
  selector: 'app-table-seat-hand-tuning-debug-panel',
  imports: [DecimalPipe],
  template: `
    <aside class="seat-hand-tuning-panel" aria-label="Opponent hand placement tuning">
      <h2>Opponent hand tuning</h2>
      <label>
        Compass seat
        <select [value]="selectedCompassSeatIndex()" (change)="onCompassSeatChange($event)">
          <option value="0">0 East</option>
          <option value="1">1 South</option>
          <option value="2">2 West</option>
          <option value="3">3 North</option>
        </select>
      </label>
      @for (spec of sliderSpecs; track sliderTrack(spec)) {
        <label>
          {{ spec.label }}
          <input
            type="range"
            [min]="spec.min"
            [max]="spec.max"
            [step]="spec.step"
            [value]="getSliderValue(spec)"
            (input)="onSliderInput(spec, $event)"
          />
          <span>{{ getSliderValue(spec) | number: '1.2-2' }}</span>
        </label>
      }
      <button type="button" (click)="resetTuning()">Reset defaults</button>
    </aside>
  `,
  styles: `
    .seat-hand-tuning-panel {
      position: absolute;
      top: 3rem;
      right: 0.5rem;
      z-index: 20;
      width: min(22rem, 90vw);
      max-height: calc(100vh - 4rem);
      overflow: auto;
      padding: 0.75rem;
      border-radius: 8px;
      background: rgb(18 20 24 / 0.92);
      color: #e8e4dc;
      font-size: 0.8rem;
      line-height: 1.35;
    }
    .seat-hand-tuning-panel h2 {
      margin: 0 0 0.5rem;
      font-size: 0.95rem;
      font-weight: 600;
    }
    .seat-hand-tuning-panel label {
      display: block;
      margin-bottom: 0.65rem;
    }
    .seat-hand-tuning-panel input[type='range'] {
      width: 100%;
      vertical-align: middle;
    }
    .seat-hand-tuning-panel button {
      margin-top: 0.25rem;
    }
  `,
})
export class TableSeatHandTuningDebugPanelComponent {
  private readonly tableBridge = inject(GameTableBridge);

  readonly sliderSpecs = getTableSeatHandTuningSliderSpecs();
  readonly selectedCompassSeatIndex = signal(0);
  private readonly sliderRevision = signal(0);

  sliderTrack(spec: TableSeatHandTuningSliderSpec): string {
    if (spec.scope === TableSeatHandTuningSliderScope.Seat && spec.seatKey !== undefined) {
      return `${spec.scope}-${spec.seatKey}`;
    }
    if (spec.globalKey !== undefined) {
      return `${spec.scope}-${spec.globalKey}`;
    }
    return spec.label;
  }

  getSliderValue(spec: TableSeatHandTuningSliderSpec): number {
    void this.sliderRevision();
    return getTableSeatHandTuningSliderValue(spec, this.selectedCompassSeatIndex());
  }

  onCompassSeatChange(event: Event): void {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    this.selectedCompassSeatIndex.set(Number(select.value));
    this.sliderRevision.update((value) => value + 1);
  }

  onSliderInput(spec: TableSeatHandTuningSliderSpec, event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    const value = Number(input.value);
    setTableSeatHandTuningFromSlider(spec, this.selectedCompassSeatIndex(), value);
    this.tableBridge.refreshSeatHandTransforms();
    this.sliderRevision.update((revision) => revision + 1);
  }

  resetTuning(): void {
    resetTableSeatHandTuning();
    this.tableBridge.refreshSeatHandTransforms();
    this.sliderRevision.update((revision) => revision + 1);
  }
}

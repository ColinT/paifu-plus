import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatchSnapshotHandKind, ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/game-protocol';
import {
  COMPASS_SEAT_WORLD_POSITIONS,
  getSeatHandTileLocalEulerAnglesForSeat,
  getTableSeatHandTuningSliderSpecs,
  getTableSeatHandTuningSliderValue,
  resetTableSeatHandTuning,
  setTableSeatHandTuningFromSlider,
  TableSeatHandTuningSliderGroup,
  TableSeatHandTuningSliderScope,
  type TableSeatHandTuningSliderSpec,
} from '@paifu/playcanvas-table';
import { GameRoomSessionService } from '../core/game-room-session.service.js';
import { GameTableBridge } from '../core/game-table-bridge.js';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state.js';

type SliderGroupSection = {
  readonly group: TableSeatHandTuningSliderGroup;
  readonly title: string;
  readonly specs: readonly TableSeatHandTuningSliderSpec[];
};

@Component({
  selector: 'app-table-seat-hand-tuning-debug-panel',
  imports: [DecimalPipe, FormsModule],
  template: `
    <aside class="seat-hand-tuning-panel" aria-label="Opponent hand placement tuning">
      <h2>Opponent hand tuning</h2>
      <p class="hint">
        Pick a seat that shows a 3D row (not your seat). Orientation sliders set PlayCanvas local
        euler for that seat; yaw is added on top of discard-pond yaw.
      </p>
      <label>
        Compass seat
        <select
          [ngModel]="selectedCompassSeatIndex()"
          (ngModelChange)="onCompassSeatSelected($event)"
        >
          @for (seat of compassSeatOptions(); track seat.index) {
            <option [ngValue]="seat.index" [disabled]="seat.isSelf">
              {{ seat.index }} {{ seat.label }}{{ seat.isSelf ? ' (you — no row)' : '' }}
            </option>
          }
        </select>
      </label>
      <p class="resolved-euler">
        Resolved local euler: X {{ resolvedLocalEuler().x | number: '1.0-1' }}° · Y
        {{ resolvedLocalEuler().y | number: '1.0-1' }}° · Z
        {{ resolvedLocalEuler().z | number: '1.0-1' }}°
      </p>
      @for (section of sliderSections; track section.group) {
        <h3>{{ section.title }}</h3>
        @for (spec of section.specs; track sliderTrack(spec)) {
          <label>
            {{ spec.label }}
            <input
              type="range"
              [min]="spec.min"
              [max]="spec.max"
              [step]="spec.step"
              [ngModel]="sliderValue(spec)"
              (ngModelChange)="onSliderModelChange(spec, $event)"
            />
            <span>{{ sliderValue(spec) | number: '1.2-2' }}</span>
          </label>
        }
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
    .seat-hand-tuning-panel h3 {
      margin: 0.75rem 0 0.35rem;
      font-size: 0.85rem;
      font-weight: 600;
      opacity: 0.95;
    }
    .seat-hand-tuning-panel .hint,
    .seat-hand-tuning-panel .resolved-euler {
      margin: 0 0 0.65rem;
      opacity: 0.85;
      font-size: 0.75rem;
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
  private readonly room = inject(GameRoomSessionService);

  readonly sliderSections: readonly SliderGroupSection[] = buildSliderSections();
  readonly selectedCompassSeatIndex = signal(1);
  private readonly sliderValueRevision = signal(0);

  readonly selfCompassSeatIndex = computed(() => {
    const link = this.room.roomLink();
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return 0;
    }
    const matchHand = link.hand.snapshot.hand;
    if (matchHand.kind !== MatchSnapshotHandKind.Shown) {
      return 0;
    }
    const seatIndex = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(matchHand.selfOriginalSeat);
    return seatIndex >= 0 ? seatIndex : 0;
  });

  readonly compassSeatOptions = computed(() => {
    const selfIndex = this.selfCompassSeatIndex();
    const labels = ['East', 'South', 'West', 'North'] as const;
    return labels.map((label, index) => ({
      index,
      label,
      isSelf: index === selfIndex,
    }));
  });

  readonly resolvedLocalEuler = computed(() => {
    void this.sliderValueRevision();
    const compassSeatIndex = this.selectedCompassSeatIndex();
    const seatPosition =
      COMPASS_SEAT_WORLD_POSITIONS[compassSeatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
    return getSeatHandTileLocalEulerAnglesForSeat(seatPosition, compassSeatIndex);
  });

  constructor() {
    effect(() => {
      const selfIndex = this.selfCompassSeatIndex();
      const selected = this.selectedCompassSeatIndex();
      if (selected === selfIndex) {
        this.selectedCompassSeatIndex.set((selfIndex + 1) % 4);
        this.sliderValueRevision.update((revision) => revision + 1);
      }
    });
  }

  sliderTrack(spec: TableSeatHandTuningSliderSpec): string {
    const seatSuffix =
      spec.scope === TableSeatHandTuningSliderScope.Seat
        ? `-${this.selectedCompassSeatIndex()}`
        : '';
    if (spec.scope === TableSeatHandTuningSliderScope.Seat && spec.seatKey !== undefined) {
      return `${spec.scope}-${spec.seatKey}${seatSuffix}`;
    }
    if (spec.globalKey !== undefined) {
      return `${spec.scope}-${spec.globalKey}`;
    }
    return spec.label;
  }

  sliderValue(spec: TableSeatHandTuningSliderSpec): number {
    void this.sliderValueRevision();
    return getTableSeatHandTuningSliderValue(spec, this.selectedCompassSeatIndex());
  }

  onCompassSeatSelected(rawIndex: number | string): void {
    const compassSeatIndex = Number(rawIndex);
    if (compassSeatIndex === this.selfCompassSeatIndex()) {
      return;
    }
    this.selectedCompassSeatIndex.set(compassSeatIndex);
    this.sliderValueRevision.update((revision) => revision + 1);
  }

  onSliderModelChange(spec: TableSeatHandTuningSliderSpec, value: number): void {
    setTableSeatHandTuningFromSlider(spec, this.selectedCompassSeatIndex(), value);
    this.tableBridge.refreshSeatHandTransforms();
    this.sliderValueRevision.update((revision) => revision + 1);
  }

  resetTuning(): void {
    resetTableSeatHandTuning();
    this.tableBridge.refreshSeatHandTransforms();
    this.sliderValueRevision.update((revision) => revision + 1);
  }
}

function buildSliderSections(): readonly SliderGroupSection[] {
  const specs = getTableSeatHandTuningSliderSpecs();
  const groupTitles: Record<TableSeatHandTuningSliderGroup, string> = {
    [TableSeatHandTuningSliderGroup.Global]: 'Global',
    [TableSeatHandTuningSliderGroup.Placement]: 'Placement',
    [TableSeatHandTuningSliderGroup.Orientation]: 'Orientation',
  };
  const order = [
    TableSeatHandTuningSliderGroup.Global,
    TableSeatHandTuningSliderGroup.Placement,
    TableSeatHandTuningSliderGroup.Orientation,
  ];
  return order.map((group) => ({
    group,
    title: groupTitles[group],
    specs: specs.filter((spec) => spec.group === group),
  }));
}

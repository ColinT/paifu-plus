import { Component, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatchGamePhase, RoomSeatKind, type RoomSeatState } from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';

const COMPASS = ['East', 'South', 'West', 'North'] as const;

@Component({
  imports: [RouterLink],
  selector: 'app-room',
  styleUrl: './room-page.component.scss',
  templateUrl: './room-page.component.html',
})
export class RoomPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly room = inject(GameRoomSessionService);

  readonly roomId = this.route.snapshot.paramMap.get('roomId') ?? '';

  protected readonly MatchGamePhase = MatchGamePhase;
  protected readonly RoomSeatKind = RoomSeatKind;

  constructor() {
    effect(() => {
      const kicked = this.room.kickedMessage();
      if (kicked) {
        void this.router.navigate(['/lobby'], { state: { kicked } });
      }
    });
    effect(() => {
      const state = this.room.roomState();
      if (state?.roomId === this.roomId && state.gamePhase === MatchGamePhase.Playing) {
        void this.router.navigate(['/room', this.roomId, 'table']);
      }
    });
  }

  isHost(): boolean {
    const state = this.room.roomState();
    if (!state) return false;
    return state.selfSeat === state.hostSeat;
  }

  isSelfReady(): boolean {
    const state = this.room.roomState();
    if (!state) return false;
    const seat = state.seats[state.selfSeat];
    return seat.occupied && seat.kind === RoomSeatKind.Human ? seat.ready : false;
  }

  seatLabel(seat: RoomSeatState, index: number): string {
    const wind = COMPASS[index] ?? `Seat ${index}`;
    if (!seat.occupied) {
      return `${wind}: empty`;
    }
    if (seat.kind === RoomSeatKind.Cpu) {
      return `${wind}: CPU`;
    }
    return `${wind}: ${seat.displayName}`;
  }

  ready(): void {
    this.room.setReady();
  }

  cancelReady(): void {
    this.room.cancelReady();
  }

  leave(): void {
    this.room.leaveRoom();
    void this.router.navigate(['/lobby']);
  }

  assignCpu(seat: number): void {
    this.room.assignCpu(seat);
  }

  unassignCpu(seat: number): void {
    this.room.unassignCpu(seat);
  }

  kick(seat: number): void {
    this.room.kickPlayer(seat);
  }

  start(): void {
    this.room.startMatch();
  }
}

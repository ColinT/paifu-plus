import { Component, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  MatchGamePhase,
  RoomSeatKind,
  getWindDisplayLabel,
  getWindForCompassSeatIndex,
  type RoomSeatState,
} from '@paifu/game-protocol';
import { getRulesetDisplayNameForRulesetId } from '@paifu/rulesets';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { RoomLinkKind, UnlinkedOutcomeKind } from '../core/game-room-link-state';
import { isLinkedRoomHost, isSelfReadyInLinkedRoom } from '../core/linked-room-queries';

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
  protected readonly RoomLinkKind = RoomLinkKind;
  protected readonly UnlinkedOutcomeKind = UnlinkedOutcomeKind;
  protected readonly isLinkedRoomHost = isLinkedRoomHost;
  protected readonly isSelfReadyInLinkedRoom = isSelfReadyInLinkedRoom;
  protected readonly getRulesetDisplayNameForRulesetId = getRulesetDisplayNameForRulesetId;

  constructor() {
    effect(() => {
      const link = this.room.roomLink();
      if (link.kind === RoomLinkKind.Kicked) {
        void this.router.navigate(['/lobby'], { state: { kicked: link.reason } });
      }
    });
    effect(() => {
      const link = this.room.roomLink();
      if (
        link.kind === RoomLinkKind.Linked &&
        link.room.roomId === this.roomId &&
        (link.room.gamePhase === MatchGamePhase.Playing ||
          link.room.gamePhase === MatchGamePhase.HandEnd)
      ) {
        void this.router.navigate(['/room', this.roomId, 'table']);
      }
    });
  }

  seatLabel(seat: RoomSeatState, index: number): string {
    const wind = getWindForCompassSeatIndex(index);
    const chair = wind === undefined ? `Seat ${index}` : getWindDisplayLabel(wind);
    if (!seat.occupied) {
      return `${chair}: empty`;
    }
    if (seat.kind === RoomSeatKind.Cpu) {
      return `${chair}: CPU`;
    }
    return `${chair}: ${seat.displayName}`;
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

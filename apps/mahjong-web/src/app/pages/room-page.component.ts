import { Component, effect, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GameRoomSessionService } from '../core/game-room-session.service';

@Component({
  selector: 'app-room',
  styleUrl: './room-page.component.scss',
  templateUrl: './room-page.component.html',
})
export class RoomPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly room = inject(GameRoomSessionService);

  constructor() {
    effect(() => {
      if (this.room.roomDisbandedReason()) {
        void this.router.navigate(['/lobby']);
      }
    });
  }

  readonly roomId = this.route.snapshot.paramMap.get('roomId') ?? '';

  ngOnInit(): void {
    if (!this.room.roomState() && this.roomId) {
      void this.room.connect(this.roomId, 'join').catch(() => undefined);
    }
  }

  isHost(): boolean {
    const state = this.room.roomState();
    if (!state) return false;
    return state.selfSeat === state.hostSeat;
  }

  isSelfReady(): boolean {
    const state = this.room.roomState();
    if (!state || state.selfSeat === null) return false;
    return state.seats[state.selfSeat]?.ready ?? false;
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

  disband(): void {
    this.room.disbandRoom();
    void this.router.navigate(['/lobby']);
  }
}

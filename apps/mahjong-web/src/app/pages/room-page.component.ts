import { Component, inject, OnInit } from '@angular/core';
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

  readonly roomId = this.route.snapshot.paramMap.get('roomId') ?? '';

  ngOnInit(): void {
    const state = this.room.roomState();
    if (state?.roomId === this.roomId) {
      return;
    }
    if (this.roomId) {
      void this.room.connectJoinRoom(this.roomId).catch(() => undefined);
    }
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
    return seat.occupied ? seat.ready : false;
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
}

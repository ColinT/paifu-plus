import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameRoomSessionService } from '../core/game-room-session.service';

@Component({
  selector: 'app-lobby',
  imports: [FormsModule],
  styleUrl: './lobby-page.component.scss',
  templateUrl: './lobby-page.component.html',
})
export class LobbyPageComponent {
  private readonly router = inject(Router);
  private readonly room = inject(GameRoomSessionService);

  readonly joinRoomId = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  async createRoom(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const assignedRoomId = await this.room.connectCreateRoom();
      await this.router.navigate(['/room', assignedRoomId]);
    } catch {
      this.error.set(this.room.connectionError() ?? 'Could not create room');
    } finally {
      this.busy.set(false);
    }
  }

  async joinRoom(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const roomId = this.joinRoomId().trim();
    if (!roomId) {
      this.error.set('Enter a five-digit room number');
      this.busy.set(false);
      return;
    }
    if (!/^\d{5}$/.test(roomId)) {
      this.error.set('Room number must be exactly five digits');
      this.busy.set(false);
      return;
    }
    try {
      await this.room.connectJoinRoom(roomId);
      await this.router.navigate(['/room', roomId]);
    } catch {
      this.error.set(this.room.connectionError() ?? 'Could not join room');
    } finally {
      this.busy.set(false);
    }
  }
}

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

  readonly roomId = signal('demo');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  async createRoom(): Promise<void> {
    await this.enterRoom((id) => this.room.connectCreateRoom(id));
  }

  async joinRoom(): Promise<void> {
    await this.enterRoom((id) => this.room.connectJoinRoom(id));
  }

  private async enterRoom(connect: (roomId: string) => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const id = this.roomId().trim();
    if (!id) {
      this.error.set('Enter a room id');
      this.busy.set(false);
      return;
    }
    try {
      await connect(id);
      await this.router.navigate(['/room', id]);
    } catch {
      this.error.set(this.room.connectionError() ?? 'Could not connect');
    } finally {
      this.busy.set(false);
    }
  }
}

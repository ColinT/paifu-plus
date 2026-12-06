import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatchRoomSessionService } from '../core/match-room-session.service';

@Component({
  selector: 'app-lobby',
  imports: [FormsModule],
  styleUrl: './lobby-page.component.scss',
  templateUrl: './lobby-page.component.html',
})
export class LobbyPageComponent {
  private readonly router = inject(Router);
  private readonly match = inject(MatchRoomSessionService);

  readonly roomId = signal('demo');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  async createRoom(): Promise<void> {
    await this.openRoom('create');
  }

  async joinRoom(): Promise<void> {
    await this.openRoom('join');
  }

  private async openRoom(mode: 'create' | 'join'): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.match.connect(this.roomId(), mode);
      await this.router.navigate(['/table', this.roomId()]);
    } catch {
      this.error.set(this.match.connectionError() ?? 'Could not connect');
    } finally {
      this.busy.set(false);
    }
  }
}

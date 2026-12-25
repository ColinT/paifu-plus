import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  drawDiscardDemoGameRuleset,
  getRulesetService,
  type RegisteredMatchRuleset,
} from '@paifu/rulesets';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { getUnlinkedErrorMessage } from '../core/game-room-link-state';
import {
  idleLobbyFormStatus,
  LobbyFormStatusKind,
  type LobbyFormStatus,
} from '../core/lobby-form-status';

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
  readonly createRulesetId = signal(drawDiscardDemoGameRuleset.id);
  readonly registeredRulesets: readonly RegisteredMatchRuleset[] =
    getRulesetService().getAllRulesets();
  readonly busy = signal(false);
  readonly status = signal<LobbyFormStatus>(idleLobbyFormStatus());

  protected readonly LobbyFormStatusKind = LobbyFormStatusKind;

  async createRoom(): Promise<void> {
    this.busy.set(true);
    this.status.set(idleLobbyFormStatus());
    try {
      const assignedRoomId = await this.room.connectCreateRoom(this.createRulesetId());
      await this.router.navigate(['/room', assignedRoomId]);
    } catch {
      const message = getUnlinkedErrorMessage(this.room.roomLink()) ?? 'Could not create room';
      this.status.set({ kind: LobbyFormStatusKind.Error, message });
    } finally {
      this.busy.set(false);
    }
  }

  async joinRoom(): Promise<void> {
    this.busy.set(true);
    this.status.set(idleLobbyFormStatus());
    const roomId = this.joinRoomId().trim();
    if (!roomId) {
      this.status.set({ kind: LobbyFormStatusKind.Error, message: 'Enter a room number' });
      this.busy.set(false);
      return;
    }
    try {
      await this.room.connectJoinRoom(roomId);
      await this.router.navigate(['/room', roomId]);
    } catch {
      const message = getUnlinkedErrorMessage(this.room.roomLink()) ?? 'Could not join room';
      this.status.set({ kind: LobbyFormStatusKind.Error, message });
    } finally {
      this.busy.set(false);
    }
  }
}

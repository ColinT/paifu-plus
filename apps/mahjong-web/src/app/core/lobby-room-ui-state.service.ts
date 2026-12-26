import { Injectable, signal } from '@angular/core';
import { LobbyRoomPendingActionKind } from '@paifu/playcanvas-table';
import { kyokuGameRuleset } from '@paifu/rulesets';
import { idleLobbyFormStatus, type LobbyFormStatus } from './lobby-form-status.js';

@Injectable({ providedIn: 'root' })
export class LobbyRoomUiStateService {
  readonly joinRoomId = signal('');
  readonly createRulesetWireId = signal(kyokuGameRuleset.id);
  readonly isBusy = signal(false);
  readonly pendingAction = signal<LobbyRoomPendingActionKind | null>(null);
  readonly formStatus = signal<LobbyFormStatus>(idleLobbyFormStatus());
}

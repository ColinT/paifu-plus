import type { Router } from '@angular/router';
import { getSentenceCaseUserMessage } from '@paifu/game-protocol';
import { LobbyFormStatusKind, type LobbyFormStatus } from './lobby-form-status.js';
import type { LobbyRoomUiStateService } from './lobby-room-ui-state.service.js';

export function bootTableToLobbyWithMessage(
  router: Router,
  uiState: LobbyRoomUiStateService,
  message: string,
): void {
  const formStatus: LobbyFormStatus = {
    kind: LobbyFormStatusKind.Error,
    message: getSentenceCaseUserMessage(message),
  };
  uiState.formStatus.set(formStatus);
  void router.navigate(['/lobby']);
}

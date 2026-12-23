import type { ClientMessage } from '@paifu/game-protocol';
import { ProtocolErrorCode } from '@paifu/game-protocol';
import { ClientMessageAuthenticationRequirement } from './client-message-authentication-requirement.js';
import { GAME_CLIENT_MESSAGE_HANDLER_REGISTRY } from './game-client-message-handler-registry.js';
import type { GameClientMessageHandlerContext } from './game-client-message-handler-context.js';
import { sendProtocolError } from './send-protocol-error.js';

export function dispatchGameClientMessage(
  context: GameClientMessageHandlerContext,
  clientMessage: ClientMessage,
): void {
  const registration = GAME_CLIENT_MESSAGE_HANDLER_REGISTRY[clientMessage.type];
  if (
    registration.authenticationRequirement ===
      ClientMessageAuthenticationRequirement.FirebaseUser &&
    context.firebaseUser === null
  ) {
    sendProtocolError(context.webSocket, ProtocolErrorCode.Unauthenticated, 'Authenticate first');
    return;
  }
  void registration.handle({ context, clientMessage });
}

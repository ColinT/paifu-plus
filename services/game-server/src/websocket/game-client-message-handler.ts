import type { ClientMessage, ClientMessageType } from '@paifu/game-protocol';
import type { ClientMessageAuthenticationRequirement } from './client-message-authentication-requirement.js';
import type { GameClientMessageHandlerContext } from './game-client-message-handler-context.js';

export type GameClientMessageHandler = (options: {
  readonly context: GameClientMessageHandlerContext;
  readonly clientMessage: ClientMessage;
}) => void | Promise<void>;

export type GameClientMessageHandlerRegistration = {
  readonly authenticationRequirement: ClientMessageAuthenticationRequirement;
  readonly handle: GameClientMessageHandler;
};

export type GameClientMessageHandlerRegistry = Record<
  ClientMessageType,
  GameClientMessageHandlerRegistration
>;

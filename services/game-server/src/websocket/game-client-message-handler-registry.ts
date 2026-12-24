import { ClientMessageType } from '@paifu/game-protocol';
import { ClientMessageAuthenticationRequirement } from './client-message-authentication-requirement.js';
import type { GameClientMessageHandlerRegistry } from './game-client-message-handler.js';
import {
  handleAssignCpuClientMessage,
  handleAuthenticateClientMessage,
  handleCancelReadyClientMessage,
  handleCreateRoomClientMessage,
  handleDismissHandEndClientMessage,
  handleGameActionClientMessage,
  handleJoinRoomClientMessage,
  handleKickPlayerClientMessage,
  handleLeaveRoomClientMessage,
  handlePingClientMessage,
  handleSetReadyClientMessage,
  handleStartMatchClientMessage,
  handleUnassignCpuClientMessage,
} from './game-client-message-handlers.js';

/**
 * One registration per wire {@link ClientMessageType} — authentication policy plus handler
 * (same pattern as {@link DRAW_DISCARD_AGARI_YAKU_DEFINITIONS} for yakus).
 */
export const GAME_CLIENT_MESSAGE_HANDLER_REGISTRY: GameClientMessageHandlerRegistry = {
  [ClientMessageType.Ping]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.None,
    handle: handlePingClientMessage,
  },
  [ClientMessageType.Authenticate]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.Authenticate,
    handle: handleAuthenticateClientMessage,
  },
  [ClientMessageType.CreateRoom]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleCreateRoomClientMessage,
  },
  [ClientMessageType.JoinRoom]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleJoinRoomClientMessage,
  },
  [ClientMessageType.LeaveRoom]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleLeaveRoomClientMessage,
  },
  [ClientMessageType.SetReady]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleSetReadyClientMessage,
  },
  [ClientMessageType.CancelReady]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleCancelReadyClientMessage,
  },
  [ClientMessageType.AssignCpu]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleAssignCpuClientMessage,
  },
  [ClientMessageType.UnassignCpu]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleUnassignCpuClientMessage,
  },
  [ClientMessageType.KickPlayer]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleKickPlayerClientMessage,
  },
  [ClientMessageType.StartMatch]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleStartMatchClientMessage,
  },
  [ClientMessageType.GameAction]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleGameActionClientMessage,
  },
  [ClientMessageType.DismissHandEnd]: {
    authenticationRequirement: ClientMessageAuthenticationRequirement.FirebaseUser,
    handle: handleDismissHandEndClientMessage,
  },
};

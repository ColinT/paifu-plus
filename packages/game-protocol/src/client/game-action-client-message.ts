import type { GameActionWire } from '../game-action-wire.js';
import { ClientMessageType } from '../message-types.js';
import type { GameActionClientMessageWire } from './parse-game-action-client-message-wire.js';
import { ClientWireMessage } from './client-wire-message.js';

export class GameActionClientMessage extends ClientWireMessage {
  readonly type = ClientMessageType.GameAction;

  constructor(
    readonly roomId: string,
    readonly action: GameActionWire,
  ) {
    super();
  }

  static fromWire(wire: GameActionClientMessageWire): GameActionClientMessage {
    if (wire.type !== ClientMessageType.GameAction) {
      throw new Error('GameActionClientMessage.fromWire expects type "game_action"');
    }
    return new GameActionClientMessage(wire.roomId, wire.action);
  }

  toWire(): GameActionClientMessageWire {
    return {
      type: ClientMessageType.GameAction,
      roomId: this.roomId,
      action: this.action,
    };
  }
}

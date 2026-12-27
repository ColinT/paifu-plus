import { Injectable, inject, signal } from '@angular/core';
import { Auth as FirebaseAuth } from '@angular/fire/auth';
import {
  ClientMessageType,
  GameActionKind,
  MatchGamePhase,
  MatchSnapshotHandKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  encodeJson,
  getSentenceCaseUserMessage,
  isPlayerInRiichi,
  parseServerMessage,
  type GameAction,
  type MatchSnapshot,
  type RoomStateServerMessage,
  ServerMessageType,
  type TileId,
} from '@paifu/game-protocol';
import {
  getAutoRiichiTsumogiriDiscardGameAction,
  isSameGameAction,
  getRulesetService,
} from '@paifu/rulesets';
import { WebSocketEvent } from '@paifu/http';
import { environment } from '../../environments/environment';
import { AuthenticationService } from './authentication.service';
import { authenticateGameServerWebSocket } from './authenticate-game-server-web-socket';
import {
  getFirebaseUserForGameServer,
  getGameServerConnectionErrorMessage,
} from './get-firebase-user-for-game-server.js';
import {
  HandViewKind,
  RoomLinkKind,
  UnlinkedOutcomeKind,
  type HandViewState,
  type RoomLinkState,
  unlinkedRoomLink,
  getLinkedRoomId,
} from './game-room-link-state.js';

@Injectable({ providedIn: 'root' })
export class GameRoomSessionService {
  private readonly auth = inject(AuthenticationService);
  private readonly firebaseAuthentication = inject(FirebaseAuth, { optional: true });
  private socket: WebSocket | null = null;
  private lastAutoRiichiDiscardSnapshotRevision: number | null = null;

  readonly roomLink = signal<RoomLinkState>(unlinkedRoomLink());

  async connectCreateRoom(rulesetId: string): Promise<string> {
    const ruleset = getRulesetService().getRuleset(rulesetId);
    if (ruleset === undefined) {
      throw new Error(`Unknown ruleset id "${rulesetId}"`);
    }
    const socket = await this.getOpenWebSocket();
    socket.send(
      encodeJson({
        type: ClientMessageType.CreateRoom,
        rulesetId: ruleset.id,
      }),
    );
    const state = await this.waitForFirstRoomState(socket);
    return state.roomId;
  }

  async connectJoinRoom(roomId: string): Promise<void> {
    const socket = await this.getOpenWebSocket();
    socket.send(encodeJson({ type: ClientMessageType.JoinRoom, roomId }));
    await this.waitForRoomState(socket, roomId);
  }

  async ensureInRoom(roomId: string): Promise<void> {
    const link = this.roomLink();
    if (link.kind === RoomLinkKind.Linked && link.room.roomId === roomId) {
      return;
    }
    this.roomLink.set(unlinkedRoomLink());
    try {
      await this.connectJoinRoom(roomId);
      await this.waitForHandViewAfterJoin(roomId);
    } catch (error) {
      const message = getGameServerConnectionErrorMessage(error);
      this.roomLink.set({
        kind: RoomLinkKind.Unlinked,
        outcome: { kind: UnlinkedOutcomeKind.Error, message },
      });
    }
  }

  setReady(): void {
    this.sendRoomMessage({ type: ClientMessageType.SetReady });
  }

  cancelReady(): void {
    this.sendRoomMessage({ type: ClientMessageType.CancelReady });
  }

  leaveRoom(): void {
    this.sendRoomMessage({ type: ClientMessageType.LeaveRoom });
    this.roomLink.set(unlinkedRoomLink());
  }

  assignCpu(seat: number): void {
    this.sendRoomMessage({ type: ClientMessageType.AssignCpu, seat });
  }

  unassignCpu(seat: number): void {
    this.sendRoomMessage({ type: ClientMessageType.UnassignCpu, seat });
  }

  kickPlayer(seat: number): void {
    this.sendRoomMessage({ type: ClientMessageType.KickPlayer, seat });
  }

  startMatch(): void {
    this.sendRoomMessage({ type: ClientMessageType.StartMatch });
  }

  dismissHandEnd(): void {
    this.sendRoomMessage({ type: ClientMessageType.DismissHandEnd });
  }

  readonly isRiichiArmed = signal(false);

  setRiichiArmed(isArmed: boolean): void {
    this.isRiichiArmed.set(isArmed);
  }

  discardTile(tileId: TileId): void {
    const link = this.roomLink();
    if (
      !this.socket ||
      link.kind !== RoomLinkKind.Linked ||
      link.hand.kind !== HandViewKind.Shown
    ) {
      return;
    }
    const snap = link.hand.snapshot;
    if (snap.hand.kind !== MatchSnapshotHandKind.Shown) {
      return;
    }
    if (this.isRiichiArmed()) {
      const riichi = snap.hand.legalActions.find(
        (action: GameAction) => action.kind === GameActionKind.Riichi && action.tileId === tileId,
      );
      if (!riichi || riichi.kind !== GameActionKind.Riichi) return;
      this.sendGameActionIfLegal(link.room.roomId, snap.hand.legalActions, riichi);
      this.isRiichiArmed.set(false);
      return;
    }
    const legal = snap.hand.legalActions.find(
      (action: GameAction) => action.kind === GameActionKind.Discard && action.tileId === tileId,
    );
    if (!legal || legal.kind !== GameActionKind.Discard) return;
    this.sendGameActionIfLegal(link.room.roomId, snap.hand.legalActions, legal);
  }

  /** Validates `action` against the current `legalActions` and sends it — claim-window calls, self-kan, etc. */
  submitGameAction(action: GameAction): void {
    const link = this.roomLink();
    if (
      !this.socket ||
      link.kind !== RoomLinkKind.Linked ||
      link.hand.kind !== HandViewKind.Shown
    ) {
      return;
    }
    const snap = link.hand.snapshot;
    if (snap.hand.kind !== MatchSnapshotHandKind.Shown) {
      return;
    }
    const legal = snap.hand.legalActions.find((candidate) => isSameGameAction(candidate, action));
    if (legal === undefined) {
      return;
    }
    this.sendGameActionIfLegal(link.room.roomId, snap.hand.legalActions, legal);
  }

  private sendGameActionIfLegal(
    roomId: string,
    legalActions: readonly GameAction[],
    action: GameAction,
  ): void {
    if (!this.socket) {
      return;
    }
    const allowed = legalActions.some((candidate) => isSameGameAction(candidate, action));
    if (!allowed) {
      return;
    }
    this.socket.send(
      encodeJson({
        type: ClientMessageType.GameAction,
        roomId,
        action,
      }),
    );
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.roomLink.set(unlinkedRoomLink());
  }

  private async getOpenWebSocket(): Promise<WebSocket> {
    this.disconnect();
    this.roomLink.set(unlinkedRoomLink());
    let firebaseUser;
    try {
      firebaseUser = await getFirebaseUserForGameServer(this.auth, this.firebaseAuthentication);
    } catch (sessionError) {
      const message = getGameServerConnectionErrorMessage(sessionError);
      this.roomLink.set({
        kind: RoomLinkKind.Unlinked,
        outcome: { kind: UnlinkedOutcomeKind.Error, message },
      });
      throw new Error(message);
    }
    const token = await firebaseUser.getIdToken();
    const base = environment.gameServerUrl;
    if (!base) {
      this.roomLink.set({
        kind: RoomLinkKind.Unlinked,
        outcome: {
          kind: UnlinkedOutcomeKind.Error,
          message: 'Game server URL is not configured.',
        },
      });
      throw new Error('Game server URL is not configured.');
    }
    const socket = new WebSocket(base);
    this.socket = socket;

    await new Promise<void>((resolve, reject) => {
      socket.addEventListener(WebSocketEvent.Open, () => resolve());
      socket.addEventListener(WebSocketEvent.Error, () => reject(new Error('WebSocket failed')));
    });

    try {
      await authenticateGameServerWebSocket(socket, token);
    } catch (authenticationError) {
      const message = getGameServerConnectionErrorMessage(authenticationError);
      this.roomLink.set({
        kind: RoomLinkKind.Unlinked,
        outcome: { kind: UnlinkedOutcomeKind.Error, message },
      });
      socket.close();
      this.socket = null;
      throw new Error(message);
    }

    socket.addEventListener(WebSocketEvent.Message, (event) => {
      try {
        const message = parseServerMessage(JSON.parse(String(event.data)));
        if (message.type === ServerMessageType.RoomState) {
          this.applyRoomState(message);
        }
        if (message.type === ServerMessageType.MatchSnapshot) {
          this.applyMatchSnapshot(message.snapshot);
        }
        if (message.type === ServerMessageType.RoomKicked) {
          this.roomLink.set({ kind: RoomLinkKind.Kicked, reason: message.reason });
        }
      } catch {
        this.roomLink.set({
          kind: RoomLinkKind.Unlinked,
          outcome: { kind: UnlinkedOutcomeKind.Error, message: 'Bad server message' },
        });
      }
    });

    return socket;
  }

  private async waitForHandViewAfterJoin(roomId: string): Promise<void> {
    const link = this.roomLink();
    if (link.kind !== RoomLinkKind.Linked || link.room.roomId !== roomId) {
      return;
    }
    if (link.room.gamePhase === MatchGamePhase.Waiting) {
      return;
    }
    if (link.hand.kind === HandViewKind.Shown) {
      return;
    }
    await new Promise<void>((resolve) => {
      const timeoutId = globalThis.setTimeout(() => resolve(), 8000);
      const intervalId = globalThis.setInterval(() => {
        const current = this.roomLink();
        if (
          current.kind === RoomLinkKind.Linked &&
          current.room.roomId === roomId &&
          current.hand.kind === HandViewKind.Shown
        ) {
          globalThis.clearTimeout(timeoutId);
          globalThis.clearInterval(intervalId);
          resolve();
        }
      }, 25);
    });
  }

  private applyRoomState(message: RoomStateServerMessage): void {
    const prior = this.roomLink();
    const hand = this.handViewAfterRoomState(message, prior);
    this.roomLink.set({ kind: RoomLinkKind.Linked, room: message, hand });
  }

  private handViewAfterRoomState(
    message: RoomStateServerMessage,
    prior: RoomLinkState,
  ): HandViewState {
    if (message.gamePhase === MatchGamePhase.Waiting) {
      return { kind: HandViewKind.Hidden };
    }
    if (prior.kind === RoomLinkKind.Linked) {
      return prior.hand;
    }
    return { kind: HandViewKind.Hidden };
  }

  private applyMatchSnapshot(snapshot: MatchSnapshot): void {
    this.roomLink.update((current) => {
      if (current.kind !== RoomLinkKind.Linked) {
        return current;
      }
      return {
        kind: RoomLinkKind.Linked,
        room: current.room,
        hand: { kind: HandViewKind.Shown, snapshot },
      };
    });
    this.submitAutoRiichiTsumogiriDiscard(snapshot);
  }

  /**
   * After riichi, each draw has only one legal discard (tsumogiri). Submit it without a hand click
   * when tsumo win is not also offered.
   */
  private submitAutoRiichiTsumogiriDiscard(snapshot: MatchSnapshot): void {
    if (this.isRiichiArmed()) {
      return;
    }
    if (snapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
      return;
    }
    if (snapshot.revision === this.lastAutoRiichiDiscardSnapshotRevision) {
      return;
    }

    const matchHand = snapshot.hand;
    const selfSeatIndex = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(matchHand.selfOriginalSeat);
    const selfSeatState = snapshot.seats[selfSeatIndex];
    if (selfSeatState?.occupied !== true) {
      return;
    }
    const discardAction = getAutoRiichiTsumogiriDiscardGameAction(
      matchHand.legalActions,
      snapshot.riichiInPlayDiscardMode,
      isPlayerInRiichi(selfSeatState.player.riichiDeclaration),
    );
    if (discardAction === null) {
      return;
    }

    const link = this.roomLink();
    if (link.kind !== RoomLinkKind.Linked) {
      return;
    }

    this.lastAutoRiichiDiscardSnapshotRevision = snapshot.revision;
    this.sendGameActionIfLegal(link.room.roomId, matchHand.legalActions, discardAction);
  }

  private waitForFirstRoomState(socket: WebSocket): Promise<RoomStateServerMessage> {
    const link = this.roomLink();
    if (link.kind === RoomLinkKind.Linked) {
      return Promise.resolve(link.room);
    }
    return this.waitForRoomStateOnSocket(socket, undefined);
  }

  private waitForRoomState(socket: WebSocket, roomId: string): Promise<RoomStateServerMessage> {
    const link = this.roomLink();
    if (link.kind === RoomLinkKind.Linked && link.room.roomId === roomId) {
      return Promise.resolve(link.room);
    }
    return this.waitForRoomStateOnSocket(socket, roomId);
  }

  private waitForRoomStateOnSocket(
    socket: WebSocket,
    roomId: string | undefined,
  ): Promise<RoomStateServerMessage> {
    const session = this;
    return new Promise<RoomStateServerMessage>((resolve, reject) => {
      function cleanup(): void {
        socket.removeEventListener(WebSocketEvent.Message, onMessage);
        socket.removeEventListener(WebSocketEvent.Close, onClose);
      }

      function onMessage(event: MessageEvent): void {
        try {
          const message = parseServerMessage(JSON.parse(String(event.data)));
          if (message.type === ServerMessageType.MatchSnapshot) {
            session.applyMatchSnapshot(message.snapshot);
            return;
          }
          if (message.type === ServerMessageType.RoomState) {
            if (roomId !== undefined && message.roomId !== roomId) {
              return;
            }
            cleanup();
            session.applyRoomState(message);
            resolve(message);
            return;
          }
          if (message.type === ServerMessageType.ProtocolError) {
            cleanup();
            const errorMessage = getSentenceCaseUserMessage(message.message);
            session.roomLink.set({
              kind: RoomLinkKind.Unlinked,
              outcome: { kind: UnlinkedOutcomeKind.Error, message: errorMessage },
            });
            reject(new Error(errorMessage));
          }
        } catch {
          cleanup();
          session.roomLink.set({
            kind: RoomLinkKind.Unlinked,
            outcome: { kind: UnlinkedOutcomeKind.Error, message: 'Bad server message' },
          });
          reject(new Error('Bad server message'));
        }
      }

      function onClose(): void {
        cleanup();
        reject(new Error('WebSocket closed before room state'));
      }

      socket.addEventListener(WebSocketEvent.Message, onMessage);
      socket.addEventListener(WebSocketEvent.Close, onClose);
    });
  }

  private sendRoomMessage(
    message:
      | { type: ClientMessageType.LeaveRoom }
      | { type: ClientMessageType.SetReady }
      | { type: ClientMessageType.CancelReady }
      | { type: ClientMessageType.AssignCpu; seat: number }
      | { type: ClientMessageType.UnassignCpu; seat: number }
      | { type: ClientMessageType.KickPlayer; seat: number }
      | { type: ClientMessageType.StartMatch }
      | { type: ClientMessageType.DismissHandEnd },
  ): void {
    const roomId = getLinkedRoomId(this.roomLink());
    if (!this.socket || roomId === undefined) return;
    this.socket.send(encodeJson({ ...message, roomId }));
  }
}

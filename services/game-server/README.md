# @paifu/game-server

Authoritative WebSocket lobby for mahjong-web (Cloud Run target).

## WebSocket auth

Clients connect with a Firebase ID token in the query string (`access_token`). The server verifies the token before accepting the socket.

## Lobby protocol

Room lifecycle messages (`create_room`, `join_room`, `leave_room`, `set_ready`, `cancel_ready`) and `room_state` pushes are defined in `@paifu/game-protocol`. Seat count and `isReadyToStart` on `room_state` come from the selected `@paifu/rulesets` lobby ruleset. Field `revision` is a SHA-256 hex hash of the shared seat snapshot (not a counter). The server removes a room from memory when no human WebSocket clients remain (explicit `leave_room` or disconnect).

Match gameplay is not implemented in this service yet; `isReadyToStart` only reports that lobby start conditions are met.

# @paifu/game-server

Authoritative WebSocket lobby for mahjong-web (Cloud Run target).

## WebSocket auth

The HTTP upgrade is anonymous. After `hello`, the client must send `authenticate` with a Firebase `idToken`. The server replies with `authenticated` before room messages are accepted. Dev `ping` works without authentication.

## Lobby protocol

Room lifecycle messages (`create_room`, `join_room`, `leave_room`, `set_ready`, `cancel_ready`) and `room_state` pushes are defined in `@paifu/game-protocol`. `create_room` does not take a `roomId`; the server assigns a random five-digit string and avoids collisions. `join_room` expects that five-digit `roomId`. Seat count and `isReadyToStart` on `room_state` come from the selected `@paifu/rulesets` lobby ruleset. Field `revision` is a SHA-256 hex hash of the shared seat snapshot (not a counter). The server removes a room from memory when no human WebSocket clients remain (explicit `leave_room` or disconnect).

Match gameplay is not implemented in this service yet; `isReadyToStart` only reports that lobby start conditions are met.

# @paifu/game-server

Authoritative WebSocket lobby for mahjong-web (Cloud Run target).

## WebSocket auth

Clients connect with a Firebase ID token in the query string (`access_token`). The server verifies the token before accepting the socket.

## Lobby protocol

Room lifecycle messages (`create_room`, `join_room`, `leave_room`, `disband_room`, `set_ready`, `cancel_ready`) and `room_state` / `room_disbanded` server pushes are defined in `@paifu/game-protocol`. Seat count and `canStart` on `room_state` come from the selected `@paifu/rulesets` lobby ruleset.

Match gameplay is not implemented in this service yet; `canStart` only reports that lobby start conditions are met.

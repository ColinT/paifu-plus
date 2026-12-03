/** Dev-only WebSocket ping lifecycle (mahjong-web home panel). */
export enum GameServerPingStatus {
  Idle = 'idle',
  Disabled = 'disabled',
  Connecting = 'connecting',
  Connected = 'connected',
  Ok = 'ok',
  Timeout = 'timeout',
  Error = 'error',
}

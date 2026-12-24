/** When a {@link ClientMessageType} may be handled on an open WebSocket. */
export enum ClientMessageAuthenticationRequirement {
  /** No Firebase session (e.g. keepalive `ping`). */
  None = 'none',
  /** Establishes the connection session (`authenticate`). */
  Authenticate = 'authenticate',
  /** Requires a verified Firebase user on the connection. */
  FirebaseUser = 'firebase_user',
}

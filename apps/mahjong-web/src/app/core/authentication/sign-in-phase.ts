/** Client sign-in flow — one transition at a time. */
export enum SignInPhase {
  Idle = 'idle',
  RedirectingToProvider = 'redirecting',
  ExchangingCode = 'exchanging',
}

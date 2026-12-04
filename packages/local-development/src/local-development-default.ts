/** Shared local dev URLs for mahjong-web (`ng serve`) and `@paifu/game-server`. */
export const LocalDevelopmentDefault = {
  gameServerPort: 8080,
  mahjongWebOrigin: 'http://localhost:4200',
} as const;

export const localGoogleOAuthRedirectUri = `${LocalDevelopmentDefault.mahjongWebOrigin}/auth/callback/google`;

export const localTwitchOAuthRedirectUri = `${LocalDevelopmentDefault.mahjongWebOrigin}/auth/callback/twitch`;

export const localGameServerHttpOrigin = `http://127.0.0.1:${LocalDevelopmentDefault.gameServerPort}`;

export const localGameServerWebSocketOrigin = `ws://localhost:${LocalDevelopmentDefault.gameServerPort}`;

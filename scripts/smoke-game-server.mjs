#!/usr/bin/env node
/**
 * Smoke test for @paifu/game-server (health + WebSocket hello/ping).
 * Server must already listen on GAME_SERVER_HTTP / GAME_SERVER_WS (defaults: local dev 8080).
 *
 * Optional: FIREBASE_ID_TOKEN — also runs authenticate (does not create a room).
 */
const httpOrigin = process.env.GAME_SERVER_HTTP ?? 'http://127.0.0.1:8080';
const wsOrigin = process.env.GAME_SERVER_WS ?? 'ws://localhost:8080';
const idToken = process.env.FIREBASE_ID_TOKEN?.trim();

function waitForOpen(webSocket) {
  return new Promise((resolve, reject) => {
    webSocket.addEventListener('open', () => resolve(), { once: true });
    webSocket.addEventListener('error', () => reject(new Error('WebSocket connection failed')), {
      once: true,
    });
  });
}

function waitForNextMessage(webSocket, label, timeoutMs = 10_000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for ${label}`));
    }, timeoutMs);
    webSocket.addEventListener(
      'message',
      (event) => {
        clearTimeout(timer);
        resolve(JSON.parse(String(event.data)));
      },
      { once: true },
    );
  });
}

async function smokeHealth() {
  const response = await fetch(`${httpOrigin}/health`);
  if (!response.ok) {
    throw new Error(`GET /health failed: HTTP ${response.status}`);
  }
  const body = await response.json();
  if (body.ok !== true) {
    throw new Error(`GET /health unexpected body: ${JSON.stringify(body)}`);
  }
  console.log(`health ok (oauthExchange configured: ${Boolean(body.oauthExchange)})`);
}

async function smokeWebSocketPing() {
  const webSocket = new WebSocket(wsOrigin);
  await waitForOpen(webSocket);
  const hello = await waitForNextMessage(webSocket, 'hello');
  if (hello.type !== 'hello') {
    throw new Error(`Expected hello, got ${JSON.stringify(hello)}`);
  }
  console.log('websocket hello ok');

  webSocket.send(JSON.stringify({ type: 'ping' }));
  const pong = await waitForNextMessage(webSocket, 'pong');
  if (pong.type !== 'pong') {
    throw new Error(`Expected pong, got ${JSON.stringify(pong)}`);
  }
  console.log('websocket ping/pong ok');

  if (idToken) {
    webSocket.send(JSON.stringify({ type: 'authenticate', idToken }));
    const authenticated = await waitForNextMessage(webSocket, 'authenticated');
    if (authenticated.type !== 'authenticated') {
      throw new Error(`Expected authenticated, got ${JSON.stringify(authenticated)}`);
    }
    console.log('websocket authenticate ok');
  }

  webSocket.close();
}

await smokeHealth();
await smokeWebSocketPing();
console.log('smoke-game-server: all checks passed');

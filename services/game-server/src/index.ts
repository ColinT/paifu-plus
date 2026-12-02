import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { WebSocketServer } from 'ws';
import {
  ClientMessageType,
  ServerMessageType,
  getClientMessage,
  getEncodedMessage,
  type ServerMessage,
} from '@paifu/game-protocol';

const PORT = Number(process.env.PORT ?? 8080);

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

const httpServer = createServer((request: IncomingMessage, response: ServerResponse) => {
  if (request.url === '/health') {
    sendJson(response, 200, { ok: true, service: '@paifu/game-server' });
    return;
  }
  response.writeHead(404);
  response.end();
});

const webSocketServer = new WebSocketServer({ server: httpServer });

webSocketServer.on('connection', (webSocket) => {
  const hello: ServerMessage = {
    type: ServerMessageType.Hello,
    service: '@paifu/game-server',
  };
  webSocket.send(getEncodedMessage(hello));
  webSocket.on('message', (data) => {
    try {
      const clientMessage = getClientMessage(JSON.parse(String(data)));
      if (clientMessage?.type === ClientMessageType.Ping) {
        const pong: ServerMessage = { type: ServerMessageType.Pong };
        webSocket.send(getEncodedMessage(pong));
      }
    } catch {
      // ignore malformed frames in skeleton
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`@paifu/game-server listening on http://localhost:${PORT} (health: /health)`);
});

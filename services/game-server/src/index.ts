import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { WebSocketServer } from 'ws';
import type { ServerMessage } from '@paifu/game-protocol';

const PORT = Number(process.env.PORT ?? 8080);

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const httpServer = createServer((req: IncomingMessage, res: ServerResponse) => {
  if (req.url === '/health') {
    sendJson(res, 200, { ok: true, service: '@paifu/game-server' });
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  const hello: ServerMessage = { type: 'hello', service: '@paifu/game-server' };
  ws.send(JSON.stringify(hello));
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(String(data)) as { type?: string };
      if (msg.type === 'ping') {
        const pong: ServerMessage = { type: 'pong' };
        ws.send(JSON.stringify(pong));
      }
    } catch {
      // ignore malformed frames in skeleton
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`@paifu/game-server listening on http://localhost:${PORT} (health: /health)`);
});
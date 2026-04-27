import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { WebSocketServer } from 'ws';
// @ts-expect-error - y-websocket types are missing
import { setupWSConnection } from 'y-websocket/bin/utils';

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0'; // Bind to all interfaces for LAN access
const port = 3000;

// Initialize Next.js
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  // Initialize WebSocket Server
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (conn, req) => {
    // Extract room code from URL path: /ws/[roomCode]?userId=...
    // IMPORTANT: must strip query string — otherwise each userId gets a separate
    // Yjs doc and sync never happens.
    const { pathname } = parse(req.url || '', false);
    const roomName = pathname?.split('/').pop() || 'default';

    console.log(`[WS] Connection for room: ${roomName}`);

    // Setup Yjs connection — all clients with the same roomName share one Y.Doc
    setupWSConnection(conn, req, { docName: roomName });
  });

  // Handle upgrade requests
  server.on('upgrade', (request, socket, head) => {
    const { pathname } = parse(request.url!, true);

    if (pathname?.startsWith('/ws')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
    // All other upgrade requests (e.g. Next.js HMR) are handled by Next.js
    // internally via its own listeners — do NOT destroy or intercept them here.
  });

  server.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> Local access: http://localhost:${port}`);
    // Note: LAN IP will be shown on the UI via /api/lan-info
  });
});

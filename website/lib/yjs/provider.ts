import * as Y from 'yjs';
// @ts-ignore
import { WebsocketProvider } from 'y-websocket';
// @ts-ignore
import { IndexeddbPersistence } from 'y-indexeddb';

export function createYjsProvider(roomCode: string, userId: string) {
  const ydoc = new Y.Doc();
  
  // Use location.hostname for LAN support, fallback to localhost
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const hostname = window.location.hostname;
  const port = window.location.port ? `:${window.location.port}` : '';
  const wsUrl = `${protocol}//${hostname}${port}/ws/${roomCode}`;

  const provider = new WebsocketProvider(wsUrl, roomCode, ydoc, {
    params: { userId },
  });

  const persistence = new IndexeddbPersistence(roomCode, ydoc);

  return { ydoc, provider, persistence };
}

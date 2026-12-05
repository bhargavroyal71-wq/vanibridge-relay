// Dumb room relay: pairs sockets by room code, forwards binary frames, logs and stores nothing.
// Deploy behind HTTPS (Render / Railway / Fly give you wss:// automatically).
const http = require('http'); const { WebSocketServer } = require('ws');
const server = http.createServer((_, res) => res.end('ok'));
const wss = new WebSocketServer({ server, maxPayload: 256 * 1024 });
const rooms = new Map();
wss.on('connection', (ws, req) => {
  const room = (req.url || '/').split('/').pop().slice(0, 32);
  const peers = rooms.get(room) || new Set();
  if (peers.size >= 2) return ws.close(1013, 'room full');
  peers.add(ws); rooms.set(room, peers);
  ws.on('message', (data, isBinary) => { for (const p of peers) if (p !== ws && p.readyState === 1) p.send(data, { binary: isBinary }); });
  ws.on('close', () => { peers.delete(ws); if (!peers.size) rooms.delete(room); });
});
server.listen(process.env.PORT || 8080);

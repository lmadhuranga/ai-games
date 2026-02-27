const fs = require('fs');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');

const ROOT = __dirname;
const OUTPUT_DIR = path.join(ROOT, 'output', 'ws-live');
const PORT = Number(process.env.WS_PORT || 5050);

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const requestPath = (req.url || '/').split('?')[0];
  if (requestPath === '/viewer') {
    sendFile(res, path.join(ROOT, 'viewer.html'));
    return;
  }

  if (requestPath === '/' || requestPath === '/index.html') {
    sendFile(res, path.join(ROOT, 'index.html'));
    return;
  }

  const safePath = path.normalize(requestPath).replace(/^([.][.][\/])+/, '');
  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  sendFile(res, filePath);
});

const wss = new WebSocketServer({ noServer: true });
const clients = new Set();

wss.on('connection', (socket) => {
  clients.add(socket);
  socket.send(JSON.stringify({ type: 'status', message: 'connected' }));
  socket.on('close', () => clients.delete(socket));
});

server.on('upgrade', (req, socket, head) => {
  if ((req.url || '').split('?')[0] !== '/ws') {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});

function broadcast(payload) {
  const message = JSON.stringify(payload);
  for (const client of clients) {
    if (client.readyState === client.OPEN) {
      client.send(message);
    }
  }
}

function shotIndex(filename) {
  const match = filename.match(/^shot-(\d+)\.png$/);
  return match ? Number(match[1]) : -1;
}

const emittedSignatures = new Map();
function streamNewFrames() {
  let files = [];
  try {
    files = fs.readdirSync(OUTPUT_DIR);
  } catch {
    return;
  }

  const shots = files
    .filter((f) => /^shot-\d+\.png$/.test(f))
    .sort((a, b) => shotIndex(a) - shotIndex(b));

  for (const file of shots) {
    const fullPath = path.join(OUTPUT_DIR, file);
    let stat;
    try {
      stat = fs.statSync(fullPath);
    } catch {
      continue;
    }
    const signature = `${stat.mtimeMs}:${stat.size}`;
    if (emittedSignatures.get(fullPath) === signature) continue;

    let imageBase64;
    try {
      imageBase64 = fs.readFileSync(fullPath).toString('base64');
    } catch {
      continue;
    }

    emittedSignatures.set(fullPath, signature);
    broadcast({
      type: 'frame',
      frame: shotIndex(file),
      image: `data:image/png;base64,${imageBase64}`,
      name: file,
      path: `/output/ws-live/${file}`,
      at: new Date().toISOString(),
    });
  }
}

setInterval(streamNewFrames, 160);

server.listen(PORT, () => {
  console.log(`WS server running on http://127.0.0.1:${PORT}`);
  console.log(`Game:   http://127.0.0.1:${PORT}`);
  console.log(`Viewer: http://127.0.0.1:${PORT}/viewer`);
  console.log(`Watching: ${OUTPUT_DIR}`);
});

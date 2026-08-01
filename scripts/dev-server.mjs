import { createServer } from 'node:http';
import { watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] || '.');
const isDevelopment = !process.argv[2];
const initialPort = Number.parseInt(process.env.PORT || '5173', 10);
const maxPortAttempts = 100;
const liveReloadClients = new Set();
let reloadTimer = null;

const liveReloadClient = `<script>
  window.__BANGUNPRO_DEV__ = true;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(async (registrations) => {
      await Promise.all(registrations.map((registration) => registration.unregister()));
      if (navigator.serviceWorker.controller && !sessionStorage.getItem('bangunpro-dev-sw-reset')) {
        sessionStorage.setItem('bangunpro-dev-sw-reset', '1');
        location.reload();
      }
    });
  }
  const liveReload = new EventSource('/__live_reload');
  liveReload.addEventListener('reload', () => location.reload());
</script>`;

function broadcastReload() {
  for (const client of liveReloadClients) {
    try {
      client.write('event: reload\ndata: update\n\n');
    } catch {
      liveReloadClients.delete(client);
    }
  }
}

if (isDevelopment) {
  watch(root, { recursive: true }, (_eventType, filename = '') => {
    const normalized = String(filename).replaceAll('\\', '/');
    if (!normalized || /^(dist|\.git|node_modules)\//.test(normalized)) return;
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(broadcastReload, 120);
  });
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function safePath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0])
    .replace(/^\/+/, '');

  const resolvedPath = normalize(
    join(root, cleanPath || 'index.html')
  );

  if (
    resolvedPath !== root &&
    !resolvedPath.startsWith(`${root}${sep}`)
  ) {
    return null;
  }

  return resolvedPath;
}

const server = createServer(async (request, response) => {
  try {
    if (isDevelopment && request.url?.split('?')[0] === '/__live_reload') {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive'
      });
      response.write('retry: 500\n\n');
      liveReloadClients.add(response);
      const heartbeat = setInterval(() => response.write(': keep-alive\n\n'), 20000);
      request.on('close', () => {
        clearInterval(heartbeat);
        liveReloadClients.delete(response);
      });
      return;
    }

    const requestedPath = safePath(request.url || '/');

    if (!requestedPath) {
      response.writeHead(403, {
        'Content-Type': 'text/plain; charset=utf-8'
      });
      response.end('Forbidden');
      return;
    }

    let filePath = requestedPath;

    try {
      const fileInfo = await stat(filePath);

      if (fileInfo.isDirectory()) {
        filePath = join(filePath, 'index.html');
      }
    } catch {
      // SPA fallback
      filePath = join(root, 'index.html');
    }

    let fileContent = await readFile(filePath);
    const extension = extname(filePath).toLowerCase();

    if (isDevelopment && extension === '.html') {
      fileContent = Buffer.from(fileContent.toString('utf8').replace('</body>', `${liveReloadClient}</body>`));
    }

    response.writeHead(200, {
      'Content-Type':
        mimeTypes[extension] || 'application/octet-stream',
      'Cache-Control': filePath.endsWith('sw.js')
        ? 'no-cache'
        : 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });

    response.end(fileContent);
  } catch (error) {
    response.writeHead(500, {
      'Content-Type': 'text/plain; charset=utf-8'
    });

    response.end(`Server error: ${error.message}`);
  }
});

function startServer(port, attempt = 0) {
  const handleError = (error) => {
    if (
      error.code === 'EADDRINUSE' &&
      attempt < maxPortAttempts
    ) {
      const nextPort = port + 1;

      console.warn(
        `Port ${port} sedang digunakan. Mencoba port ${nextPort}...`
      );

      startServer(nextPort, attempt + 1);
      return;
    }

    console.error(`Gagal menjalankan server: ${error.message}`);
    process.exit(1);
  };

  server.once('error', handleError);

  server.listen(port, '0.0.0.0', () => {
    server.removeListener('error', handleError);

    const address = server.address();
    const activePort =
      typeof address === 'object' && address
        ? address.port
        : port;

    console.log('');
    console.log(`BangunPro berjalan di http://localhost:${activePort}`);
    if (isDevelopment) console.log('Live reload aktif. Perubahan file akan langsung dimuat ulang.');
    console.log('Tekan Ctrl+C untuk menghentikan server.');
    console.log('');
  });
}

startServer(initialPort);

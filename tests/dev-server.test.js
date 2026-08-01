import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const triggerFile = resolve(root, 'src', '.live-reload-test.tmp');

test('server development memuat ulang halaman saat source berubah', { timeout: 12000 }, async () => {
  const server = spawn(process.execPath, ['scripts/dev-server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    const port = await new Promise((resolvePort, reject) => {
      const timer = setTimeout(() => reject(new Error('Server tidak siap tepat waktu.')), 5000);
      server.stdout.on('data', (chunk) => {
        const match = chunk.toString().match(/localhost:(\d+)/);
        if (!match) return;
        clearTimeout(timer);
        resolvePort(Number(match[1]));
      });
      server.once('error', reject);
      server.once('exit', (code) => {
        if (code) reject(new Error(`Server berhenti dengan kode ${code}.`));
      });
    });

    const baseUrl = `http://127.0.0.1:${port}`;
    const html = await (await fetch(baseUrl)).text();
    assert.match(html, /window\.__BANGUNPRO_DEV__ = true/);
    assert.match(html, /new EventSource\('\/__live_reload'\)/);

    const controller = new AbortController();
    const response = await fetch(`${baseUrl}/__live_reload`, { signal: controller.signal });
    assert.equal(response.headers.get('content-type'), 'text/event-stream');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    await reader.read();

    await writeFile(triggerFile, String(Date.now()), 'utf8');
    let eventText = '';
    const deadline = Date.now() + 4000;
    while (!eventText.includes('event: reload') && Date.now() < deadline) {
      const result = await Promise.race([
        reader.read(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Event reload tidak diterima.')), 4500))
      ]);
      if (result.done) break;
      eventText += decoder.decode(result.value, { stream: true });
    }
    controller.abort();
    assert.match(eventText, /event: reload\ndata: update/);
  } finally {
    await rm(triggerFile, { force: true });
    server.kill();
  }
});

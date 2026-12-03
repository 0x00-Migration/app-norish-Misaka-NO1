import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { socketIsAlive, socketRelay } from '../src/socket-relay.ts';

test('shared socket relay preserves HTTP bodies and upgrade streams', { timeout: 15000 }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'norish-relay-'));
  const socketPath = (name: string) => process.platform === 'win32'
    ? `\\\\.\\pipe\\norish-${process.pid}-${root.split(/[\\/]/).at(-1)}-${name}`
    : join(root, name);
  const upstream = socketPath('upstream.sock');
  const endpoint = socketPath('http.sock');
  const http = createServer((req, res) => req.pipe(res));
  http.on('upgrade', (_req, socket, head) => {
    socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: test\r\n\r\n');
    if (head.length) socket.write(head);
    socket.pipe(socket);
  });
  http.listen(upstream);
  await once(http, 'listening');
  const relay = await socketRelay(endpoint, upstream);
  try {
    assert.equal(await socketIsAlive(endpoint), true);
    const body = Buffer.alloc(2 * 1024 * 1024, 'a');
    const echoed = await new Promise<Buffer>((resolve, reject) => {
      const req = request({ socketPath: endpoint, method: 'POST', path: '/echo', headers: { 'content-length': body.length } }, res => {
        const chunks: Buffer[] = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      });
      req.on('error', reject);
      req.end(body);
    });
    assert.deepEqual(echoed, body, 'large responses must not be truncated on close');
    const tunnel = createConnection(endpoint);
    await once(tunnel, 'connect');
    const upgraded = await new Promise<string>((resolve, reject) => {
      let received = '';
      tunnel.on('data', bytes => {
        received += bytes.toString();
        if (received.endsWith('upgrade-bytes')) resolve(received);
      });
      tunnel.on('error', reject);
      tunnel.write('GET /trpc HTTP/1.1\r\nHost: acde.local\r\nConnection: Upgrade\r\nUpgrade: test\r\n\r\nupgrade-bytes');
    });
    assert.match(upgraded, /^HTTP\/1\.1 101/);
    assert.ok(upgraded.endsWith('upgrade-bytes'));
    const tunnelClosed = once(tunnel, 'close');
    await relay.close();
    await tunnelClosed;
    assert.equal(await socketIsAlive(endpoint), false);
  } finally {
    await relay.close();
    await new Promise<void>(resolve => { http.closeAllConnections(); http.close(() => resolve()); });
    await rm(root, { recursive: true, force: true });
  }
});

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parserApiFetch } from '../src/parser-transport.ts';

test('private parser transport preserves data, failures, cancellation and limits', { timeout: 15000 }, async t => {
  const socket = process.platform === 'win32'
    ? `\\\\.\\pipe\\norish-parser-${process.pid}-${Date.now()}`
    : join(tmpdir(), `np-${process.pid}-${Date.now()}.sock`);
  const server = createServer(async (request, response) => {
    if (request.url === '/interrupt') {
      response.writeHead(200, { 'content-length': '1000' });
      response.write('partial');
      setImmediate(() => response.destroy());
      return;
    }
    if (request.url === '/abort') {
      response.writeHead(200);
      response.write('pending');
      return;
    }
    if (request.url === '/oversized') {
      response.end(Buffer.alloc(33 * 1024 * 1024));
      return;
    }
    if (request.url === '/empty') { response.writeHead(204); response.end(); return; }
    if (request.url === '/failure') { response.writeHead(503); response.end('unavailable'); return; }
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    response.setHeader('content-type', 'application/json; charset=utf-8');
    response.end(JSON.stringify({ path: request.url, body: Buffer.concat(chunks).toString('utf8'), header: request.headers['x-test'] }));
  });
  const previous = process.env.PARSER_API_SOCKET;
  t.after(() => {
    if (previous === undefined) delete process.env.PARSER_API_SOCKET;
    else process.env.PARSER_API_SOCKET = previous;
    server.closeAllConnections();
    server.close();
  });
  server.listen(socket);
  await once(server, 'listening');
  process.env.PARSER_API_SOCKET = socket;
  const response = await parserApiFetch('http://parser/recipe?source=test', {
    method: 'POST', headers: { 'x-test': 'native' }, body: '番茄炒蛋 🍳',
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { path: '/recipe?source=test', body: '番茄炒蛋 🍳', header: 'native' });
  assert.equal((await parserApiFetch('http://parser/empty')).body, null);
  const failure = await parserApiFetch('http://parser/failure');
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), 'unavailable');
  await assert.rejects(parserApiFetch('http://parser/interrupt'));
  await assert.rejects(parserApiFetch('http://parser/oversized'), /32 MiB|interrupted/);
  const controller = new AbortController();
  const pending = parserApiFetch('http://parser/abort', { signal: controller.signal });
  setTimeout(() => controller.abort(), 30);
  await assert.rejects(pending, /abort/i);
  await assert.rejects(parserApiFetch('http://parser/', { method: 'POST', body: new Uint8Array([1]) }), /string body/);
});

test('without private socket the original TCP fetch transport remains available', async t => {
  const previous = process.env.PARSER_API_SOCKET;
  delete process.env.PARSER_API_SOCKET;
  const server = createServer((_request, response) => response.end('tcp fallback'));
  t.after(() => {
    if (previous === undefined) delete process.env.PARSER_API_SOCKET;
    else process.env.PARSER_API_SOCKET = previous;
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  assert.equal(await (await parserApiFetch(`http://127.0.0.1:${address.port}/`)).text(), 'tcp fallback');
});

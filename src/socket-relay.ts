import { chmod } from 'node:fs/promises';
import { createConnection, createServer, type Socket } from 'node:net';

/** Forward the byte stream, including HTTP upgrades, without rewriting requests. */
export async function socketRelay(listenOn: string | number, upstream: string) {
  const connections = new Set<Socket>();
  let closed = false;
  const server = createServer({ allowHalfOpen: true }, source => {
    connections.add(source);
    let currentTarget: Socket | undefined;
    source.pause();
    source.on('error', () => source.destroy());
    source.once('close', () => { connections.delete(source); currentTarget?.destroy(); });
    const deadline = Date.now() + 30_000;
    const connect = () => {
      if (closed || source.destroyed) return;
      const target = createConnection(upstream);
      currentTarget = target;
      connections.add(target);
      let connected = false;
      target.once('connect', () => {
        connected = true;
        if (source.destroyed) { target.destroy(); return; }
        source.pipe(target);
        target.pipe(source);
        source.resume();
      });
      target.on('error', () => {
        target.destroy();
        if (connected || closed || Date.now() >= deadline) source.destroy();
        else setTimeout(connect, 100).unref();
      });
      target.once('close', () => {
        connections.delete(target);
        if (connected && !target.readableEnded) source.destroy();
      });
    };
    connect();
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    const listening = () => {
      server.removeListener('error', reject);
      resolve();
    };
    if (typeof listenOn === 'string') server.listen(listenOn, listening);
    else server.listen(listenOn, listening);
  });
  if (typeof listenOn === 'string' && process.platform !== 'win32') await chmod(listenOn, 0o600);
  return {
    async close() {
      if (closed) return;
      closed = true;
      const stopped = new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      for (const socket of connections) socket.destroy();
      await stopped;
    },
  };
}

export function socketIsAlive(path: string): Promise<boolean> {
  return new Promise(resolve => {
    const socket = createConnection(path);
    const finish = (alive: boolean) => { socket.destroy(); resolve(alive); };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(500, () => finish(false));
  });
}

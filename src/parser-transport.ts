import { request } from "node:http";

/** The parser is a private native child, so requests use its AF_UNIX socket on Dopame. */
export function parserApiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const socketPath = process.env.PARSER_API_SOCKET;
  if (!socketPath) return fetch(url, init);
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const headers = Object.fromEntries(new Headers(init.headers));
    const req = request({
      socketPath, path: target.pathname + target.search, method: init.method ?? "GET",
      headers, signal: init.signal ?? undefined,
    }, response => {
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 32 * 1024 * 1024) {
          response.destroy(new Error("Parser response exceeds 32 MiB"));
          return;
        }
        chunks.push(chunk);
      });
      response.once("error", reject);
      response.once("aborted", () => reject(new Error("Parser response interrupted")));
      response.once("end", () => {
        const resultHeaders = new Headers();
        for (const [name, value] of Object.entries(response.headers)) {
          if (Array.isArray(value)) value.forEach(part => resultHeaders.append(name, part));
          else if (value !== undefined) resultHeaders.set(name, value);
        }
        const status = response.statusCode ?? 502;
        resolve(new Response([204, 205, 304].includes(status) ? null : new Uint8Array(Buffer.concat(chunks)), { status, headers: resultHeaders }));
      });
    });
    req.once("error", reject);
    if (init.body !== undefined && init.body !== null) {
      if (typeof init.body !== "string") { req.destroy(new Error("Parser requests require a string body")); return; }
      req.end(init.body);
    } else req.end();
  });
}

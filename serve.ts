// Aurora Sheet — tiny static server for local playtesting.
// Serves everything under game/ and nothing outside it.

import { createServer, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameRoot = resolve(join(repoRoot, "game"));
const port = Number(process.env.PORT ?? 8080);

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function replyText(res: ServerResponse, status: number, body: string): void {
  res.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  res.end(body);
}

// Turn a request path into an absolute file path inside gameRoot,
// or null when it tries to escape (../, encoded variants, and friends).
function resolveInsideGame(urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const candidate = resolve(join(gameRoot, normalize(relative)));
  if (candidate !== gameRoot && !candidate.startsWith(gameRoot + sep)) {
    return null;
  }
  return candidate;
}

const server = createServer(async (req, res) => {
  const urlPath = new URL(req.url ?? "/", "http://localhost").pathname;
  const filePath = resolveInsideGame(urlPath);

  if (filePath === null) {
    replyText(res, 403, "Forbidden\n");
    return;
  }

  try {
    const data = await readFile(filePath);
    const type = MIME_TYPES[extname(filePath).toLowerCase()] ??
      "application/octet-stream";
    res.writeHead(200, { "content-type": type, "content-length": data.length });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    replyText(res, 404, "Not found\n");
  }
});

server.listen(port, () => {
  console.log(`Aurora Sheet serving ${gameRoot} at http://localhost:${port}/`);
});

const http = require("http");
const fs = require("fs");
const path = require("path");
const { httpError, sendError } = require("./lib/http");

// Local-only server. Named dev-server.js so Vercel does not treat it as the app entry.
const ROOT = __dirname;
const API_DIR = path.join(ROOT, "api");
const PORT = Number(process.env.PORT) || 3000;
const HIDDEN_FILES = new Set(["server.js", "dev-server.js", "package.json", "package-lock.json", "vercel.json"]);
const HIDDEN_DIRS = new Set(["data", "node_modules", "api", "lib"]);
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

if (!process.env.ADMIN_PASSWORD) {
  console.warn("ADMIN_PASSWORD is not set. The default password (admin123) is in use. Set ADMIN_PASSWORD before publishing.");
}
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.warn("BLOB_READ_WRITE_TOKEN is not set. Content is saved to data/content.json and uploads will fail.");
}

async function serveStatic(req, res, pathname) {
  let relative = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, "");
  if (relative === "") relative = "index.html";
  if (relative === "admin") relative = "admin.html";

  const filePath = path.resolve(ROOT, relative);
  const rel = path.relative(ROOT, filePath);
  const top = rel.split(path.sep)[0];
  if (rel.startsWith("..") || path.isAbsolute(rel)) throw httpError(403, "Forbidden.");
  if (HIDDEN_FILES.has(rel) || HIDDEN_DIRS.has(top) || top.startsWith(".")) {
    throw httpError(404, "Not found.");
  }

  let stat;
  try {
    stat = await fs.promises.stat(filePath);
  } catch {
    throw httpError(404, "Not found.");
  }
  if (!stat.isFile()) throw httpError(404, "Not found.");

  const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(filePath).pipe(res);
}

// Local API: each /api/<name> maps to api/<name>.js, the same handler Vercel runs.
async function serveApi(req, res, pathname) {
  const name = pathname.slice("/api/".length);
  if (!/^[a-z-]+$/.test(name)) throw httpError(404, "Not found.");

  const file = path.join(API_DIR, `${name}.js`);
  if (!fs.existsSync(file)) throw httpError(404, "Not found.");

  const handler = require(file);
  return handler(req, res);
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, "http://localhost");

    if (pathname.startsWith("/api/")) return await serveApi(req, res, pathname);
    if (req.method !== "GET" && req.method !== "HEAD") throw httpError(405, "Method not allowed.");
    return await serveStatic(req, res, pathname);
  } catch (err) {
    const error = err instanceof URIError ? httpError(400, "Bad request.") : err;
    if (res.headersSent) return res.end();
    sendError(res, error);
  }
});

server.listen(PORT, () => {
  console.log(`BMS Safety Nets running at http://localhost:${PORT}`);
  console.log(`Admin console: http://localhost:${PORT}/admin`);
});

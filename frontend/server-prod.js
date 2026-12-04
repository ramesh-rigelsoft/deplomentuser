const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 4000);
const MAIN_BACKEND_HOST = process.env.MAIN_BACKEND_HOST || "127.0.0.1";
const MAIN_BACKEND_PORT = Number(process.env.MAIN_BACKEND_PORT || 8089);
const BRANCH_BACKEND_PORT = Number(process.env.BRANCH_BACKEND_PORT || 8078);
const BUILD_DIR = path.resolve(__dirname, "build");
const PUBLIC_DIR = path.resolve(__dirname, "public");

const BRANCH_API_PREFIXES = [
  "/api/items/",
  "/api/sales/",
  "/api/dashboard/",
  "/api/inventory/",
  "/api/expense/",
  "/api/garbage/",
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

function proxyApiRequest(req, res) {
  const urlPath = req.url || "/";
  const isBranchApi = BRANCH_API_PREFIXES.some((prefix) => urlPath.startsWith(prefix));
  const targetPort = isBranchApi ? BRANCH_BACKEND_PORT : MAIN_BACKEND_PORT;

  const headers = { ...req.headers };
  headers["x-forwarded-host"] = req.headers.host || "";
  if (!headers["x-forwarded-proto"]) {
    headers["x-forwarded-proto"] = "http";
  }

  const proxyReq = http.request(
    {
      hostname: MAIN_BACKEND_HOST,
      port: targetPort,
      path: urlPath,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on("error", (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
    }
    res.end(
      JSON.stringify({
        status: "BAD_GATEWAY",
        code: 502,
        message: `Backend unavailable on port ${targetPort}: ${err.message}`,
      })
    );
  });

  req.pipe(proxyReq, { end: true });
}

function serveStaticOrSpa(req, res) {
  if (!fs.existsSync(BUILD_DIR)) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Production build folder not found. Run 'npm run build' first.");
    return;
  }

  const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
  const relativePath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  let targetFile = path.resolve(BUILD_DIR, relativePath);

  if (!targetFile.startsWith(BUILD_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    const publicFallback = path.resolve(PUBLIC_DIR, relativePath);
    if (
      relativePath &&
      relativePath !== "index.html" &&
      publicFallback.startsWith(PUBLIC_DIR) &&
      fs.existsSync(publicFallback) &&
      !fs.statSync(publicFallback).isDirectory()
    ) {
      targetFile = publicFallback;
    } else {
      targetFile = path.join(BUILD_DIR, "index.html");
    }
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const cacheControl =
    targetFile.endsWith("index.html") || ext === ".xml" || ext === ".txt"
      ? "no-cache, no-store, must-revalidate"
      : "public, max-age=31536000, immutable";

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
  });
  fs.createReadStream(targetFile).pipe(res);
}

const server = http.createServer((req, res) => {
  const urlPath = req.url || "/";
  if (urlPath === "/api" || urlPath.startsWith("/api/")) {
    proxyApiRequest(req, res);
  } else {
    serveStaticOrSpa(req, res);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`QunicApp Production Server listening on http://localhost:${PORT}`);
  console.log(`Proxying /api/* -> http://${MAIN_BACKEND_HOST}:${MAIN_BACKEND_PORT} (branch APIs -> :${BRANCH_BACKEND_PORT})`);
});

// Minimal static server. Audio is fetched as binary, so file:// will not work.
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { extname, join, normalize } = require("node:path");

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
const port = process.env.PORT || 4173;

createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  const file = join(process.cwd(), normalize(url === "/" ? "/index.html" : url));
  if (!file.startsWith(process.cwd())) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("404");
  }
}).listen(port, () => console.log(`Taman Huruf → http://localhost:${port}`));

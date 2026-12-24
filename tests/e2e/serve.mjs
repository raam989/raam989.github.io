// A tiny static server for a built site, so the tests run against it on their own port.
// Arguments: port, folder of the site (default dist).
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const port = Number(process.argv[2] ?? 4399);
const folder = process.argv[3] ?? 'dist';
const root = resolve(import.meta.dirname, '../..', folder);
if (!existsSync(join(root, 'index.html'))) {
  const command = folder.startsWith('.many') ? 'npm run build:many' : 'npm run build';
  console.error(`Nothing to serve: ${root} has no index.html. Run "${command}" first.`);
  process.exit(1);
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};

createServer(async (request, response) => {
  let status = 200;
  let file = join(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
  try {
    if (file !== root && !file.startsWith(root + sep)) throw new Error('outside the site');
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    await stat(file);
  } catch {
    status = 404;
    file = join(root, '404.html');
  }
  response.writeHead(status, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  response.end(await readFile(file));
}).listen(port, '127.0.0.1');

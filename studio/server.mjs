import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dev } from 'astro';
import { homepageSchema } from '../src/data/schema.mjs';
import { publish } from './publish.mjs';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const host = '127.0.0.1';
const port = Number(process.env.STUDIO_PORT || 4174);
const origin = 'http://' + host + ':' + port;
const file = 'src/data/homepage.json';
const hash = data => createHash('sha256').update(data).digest('hex');
const drafts = globalThis.homepagePreviews = new Map();
const uploads = new Map();
let busy = false;
let renderer;

const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };
const assetPattern = /^studio-media\/[0-9a-f]{64}\.(jpg|png|webp|pdf)$/;

function upload(bytes) {
  const header = bytes.subarray(0, 12).toString('hex');
  let ext;
  if (header.startsWith('ffd8ff')) ext = 'jpg';
  if (header.startsWith('89504e470d0a1a0a')) ext = 'png';
  if (header.startsWith('255044462d')) ext = 'pdf';
  if (header.startsWith('52494646') && header.endsWith('57454250')) ext = 'webp';
  if (!ext) throw Error('Choose a JPEG, PNG, WebP or PDF file.');
  const path = 'studio-media/' + hash(bytes) + '.' + ext;
  uploads.set(path, bytes);
  if (uploads.size > 8) uploads.delete(uploads.keys().next().value);
  return { path };
}

async function preview(content) {
  const id = randomUUID();
  drafts.set(id, content);
  try {
    const response = await fetch('http://' + host + ':' + renderer.address.port + '/homepage/', {
      headers: { 'x-homepage-preview': id }, signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error('Preview failed. Check the Studio terminal.');
    return { html: await response.text() };
  } finally {
    drafts.delete(id);
  }
}

async function save({ content, revision }) {
  const result = homepageSchema.safeParse(content);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw Error(issue.path.join('.') + ' — ' + issue.message);
  }
  if (hash(await readFile(file)) !== revision) throw Error('Content changed on disk. Reload before saving.');
  const { profile } = result.data;
  const files = [file];
  for (const path of [profile.avatarPath, profile.cvUrl].filter(Boolean)) {
    const target = 'public/' + path;
    if (assetPattern.test(path)) {
      const bytes = uploads.get(path);
      if (bytes) {
        await mkdir('public/studio-media', { recursive: true });
        await writeFile(target, bytes);
      }
      files.push(target);
    }
    await readFile(target);
  }
  // An external editor may have saved while media was being written.
  if (hash(await readFile(file)) !== revision) throw Error('Content changed on disk. Reload before saving.');
  const json = JSON.stringify(result.data, null, 2) + '\n';
  if (hash(json) !== revision) {
    const tmp = file + '.' + randomUUID() + '.tmp';
    await writeFile(tmp, json);
    await rename(tmp, file);
  }
  return { revision: hash(json), files };
}

const staticFiles = {
  '/': ['studio/index.html', 'text/html'],
  '/studio.js': ['studio/studio.js', 'text/javascript'],
  '/studio.css': ['studio/studio.css', 'text/css'],
  '/academic.css': ['src/styles/academic.css', 'text/css'],
};

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  const send = (status, body, type = 'application/json') => {
    res.writeHead(status, { 'Content-Type': type });
    res.end(type === 'application/json' ? JSON.stringify(body) : body);
  };
  if (req.headers.host !== host + ':' + port) return send(403, {});
  try {
    const path = req.url;
    if (req.method === 'GET') {
      if (Object.hasOwn(staticFiles, path)) {
        const [name, type] = staticFiles[path];
        return send(200, await readFile(name), type + '; charset=utf-8');
      }
      if (path === '/api/content') {
        const raw = await readFile(file);
        return send(200, { content: JSON.parse(raw), revision: hash(raw) });
      }
      const asset = path.slice('/homepage/'.length);
      if (path.startsWith('/homepage/') && (assetPattern.test(asset) || /^images\/[\w-]+\.(jpg|png|webp)$/.test(asset))) {
        return send(200, uploads.get(asset) || await readFile('public/' + asset), types[asset.split('.').pop()]);
      }
      return send(404, {});
    }
    if (req.method !== 'POST' || req.headers.origin !== origin || req.headers['x-studio'] !== '1') return send(403, {});
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 16 * 1024 * 1024) return send(413, { error: 'Maximum file size is 16 MB.' });
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    if (path === '/api/upload') return send(200, upload(bytes));
    const data = JSON.parse(bytes.toString());
    if (path === '/api/preview') return send(200, await preview(data.content));
    if (!['/api/save','/api/publish'].includes(path)) return send(404, {});
    if (busy) return send(409, { error: 'Another save or publish is in progress.' });
    busy = true;
    try {
      const { revision, files } = await save(data);
      if (path === '/api/save') return send(200, { revision, message: 'Saved locally.' });
      try {
        return send(200, { revision, ...await publish(files) });
      } catch (err) {
        return send(409, { revision, error: 'Saved locally. Publish failed. ' + (err.stderr || err.message) });
      }
    } finally { busy = false; }
  } catch (err) { send(400, { error: err.message }); }
});

function openStudio() {
  console.log('Homepage Studio  ' + origin + '  (Ctrl+C to stop)');
  if (process.platform === 'win32' && !process.argv.includes('--no-open')) {
    spawn('explorer.exe', [origin], { windowsHide: true });
  }
}

const running = await fetch(origin + '/api/content', { signal: AbortSignal.timeout(1200) })
  .then(res => res.json()).catch(() => null);
if (running?.content?.profile && running.revision) {
  openStudio();
  process.exit(0);
}

renderer = await dev({
  output: 'server',
  server: { host, port: port + 1 }, devToolbar: { enabled: false }, logLevel: 'error',
  // Preview requests carry the entire draft, so file watching and HMR are unnecessary.
  vite: { server: { cors: false, hmr: false, watch: null } },
});
server.listen(port, host, openStudio);

// Serves the app and stores entries in a JSON file. No packages needed.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PASSWORD = process.env.APP_PASSWORD;
const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
if (!PASSWORD) { console.error('Set APP_PASSWORD first.'); process.exit(1); }

const FILES = ['index.html', 'styles.css', 'js/format.js', 'js/excel.js', 'js/storage.js', 'js/charts.js', 'js/app.js'];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const hash = text => crypto.createHash('sha256').update(text).digest();

function allowed(req) {
  const [, encoded = ''] = (req.headers.authorization || '').split(' ');
  const decoded = Buffer.from(encoded, 'base64').toString();
  const given = decoded.slice(decoded.indexOf(':') + 1);
  return crypto.timingSafeEqual(hash(given), hash(PASSWORD));
}

function read() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch (err) {
    if (err.code === 'ENOENT') return { version: 0, data: null };
    throw err;   // never overwrite a file we cannot read
  }
}

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

http.createServer((req, res) => {
  if (!allowed(req)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Saving Book"');
    return setTimeout(() => send(res, 401, 'Password needed', 'text/plain'), 500);
  }
  const url = req.url.split('?')[0].slice(1) || 'index.html';
  try {
    if (url === 'api/data' && req.method === 'GET') return send(res, 200, JSON.stringify(read()));
    if (url === 'api/data' && req.method === 'PUT') {
      if (req.headers['content-type'] !== 'application/json') return send(res, 415, '{}');
      let text = '';
      req.on('data', chunk => { text += chunk; if (text.length > 5e6) req.destroy(); });
      return req.on('end', () => {
        try {
          const { version, data } = JSON.parse(text);
          if (!data || !Array.isArray(data.entries)) return send(res, 400, '{}');
          if (version !== read().version) return send(res, 409, '{}');
          fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify({ version: version + 1, data }));
          fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
          send(res, 200, JSON.stringify({ version: version + 1 }));
        } catch (err) { console.error(err); send(res, 500, '{}'); }
      });
    }
    if (FILES.includes(url)) return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', url)), TYPES[path.extname(url)]);
    send(res, 404, 'Not found', 'text/plain');
  } catch (err) { console.error(err); send(res, 500, '{}'); }
}).listen(PORT, () => console.log('Saving Book on http://localhost:' + PORT));

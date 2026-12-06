'use strict';

/* =====================================================================
   Sofra Zaman - back end
   Node.js only, no external packages (no npm install needed).

   Run:    node server.js        (or double-click start.bat on Windows)
   Site:   http://localhost:3000
   Admin:  http://localhost:3000/admin.html

   Data is stored as JSON files in the data/ folder.
   ===================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/* ----------------------------- settings ----------------------------- */

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// مفتاح لوحة الإدارة - غيّريه قبل ما ترفعي الموقع
const ADMIN_KEY = process.env.ADMIN_KEY || 'sofra-admin-2026';

const VERSION = '1.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const MENU_FILE = path.join(DATA_DIR, 'menu.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'reservations.json');

const STATUSES = ['new', 'confirmed', 'cancelled'];
const MAX_BODY = 64 * 1024;

/* ----------------------------- helpers ------------------------------ */

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    return fallback;
  }
}

// كتابة آمنة: بنكتب في ملف مؤقت وبعدين بنستبدل، فالملف مايتقطعش في النص
function writeJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function newId(prefix) {
  return prefix + '-' + crypto.randomBytes(4).toString('hex');
}

function clean(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(text);
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('too-large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(new Error('bad-json'));
      }
    });
    req.on('error', reject);
  });
}

/* --------------------------- rate limiting -------------------------- */

const hits = new Map();

function tooMany(ip, max, windowMs) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now > rec.reset) {
    hits.set(ip, { count: 1, reset: now + windowMs });
    return false;
  }
  rec.count += 1;
  return rec.count > max;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of hits) if (now > rec.reset) hits.delete(ip);
}, 60000).unref();

/* ----------------------------- admin -------------------------------- */

function isAdmin(req, url) {
  const given = String(req.headers['x-admin-key'] || url.searchParams.get('key') || '');
  const a = Buffer.from(given);
  const b = Buffer.from(ADMIN_KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------------------------- validation ---------------------------- */

const MESSAGES = {
  name: { en: 'Please write your name.', ar: 'اكتب اسمك من فضلك.' },
  phone: { en: 'Please write a valid phone number.', ar: 'اكتب رقم موبايل صحيح.' },
  date: { en: 'Pick a date from today onwards.', ar: 'اختاري تاريخ من النهارده أو بعده.' },
  guests: { en: 'Guests must be between 1 and 20.', ar: 'عدد الأشخاص لازم يكون من 1 لـ 20.' }
};

function validateBooking(body) {
  const errors = {};
  const name = clean(body.name, 60);
  const phone = clean(body.phone, 25);
  const date = clean(body.date, 10);
  const guests = clean(body.guests, 4);
  const note = clean(body.note, 400);

  if (name.length < 2) errors.name = MESSAGES.name;

  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) errors.phone = MESSAGES.phone;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || date < todayISO()) {
    errors.date = MESSAGES.date;
  }

  if (!/^([1-9]|1[0-9]|20)$/.test(guests)) errors.guests = MESSAGES.guests;

  return { errors, value: { name, phone, date, guests: Number(guests), note } };
}

/* --------------------------- static files --------------------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

function serveStatic(res, urlPath) {
  let rel;
  try {
    rel = decodeURIComponent(urlPath);
  } catch (err) {
    return sendText(res, 400, 'Bad request');
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  if (rel === '/admin') rel = '/admin.html';

  const filePath = path.join(PUBLIC_DIR, path.normalize(rel));
  if (!filePath.startsWith(PUBLIC_DIR)) return notFound(res);

  fs.readFile(filePath, (err, data) => {
    if (err) return notFound(res);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    res.end(data);
  });
}

function notFound(res) {
  const text = '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8">'
    + '<title>404</title><body style="font-family:system-ui;text-align:center;padding:80px">'
    + '<h1>الصفحة مش موجودة</h1><p><a href="/">ارجعي للصفحة الرئيسية</a></p></body></html>';
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(text);
}

/* ------------------------------ CSV --------------------------------- */

function csvCell(value) {
  const text = String(value == null ? '' : value);
  return '"' + text.replace(/"/g, '""') + '"';
}

/* ----------------------------- routing ------------------------------ */

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const pathname = url.pathname;
  const method = req.method || 'GET';
  const ip = req.socket.remoteAddress || 'unknown';

  try {
    /* --- public API --- */

    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, service: 'sofra-zaman', version: VERSION, uptime: Math.round(process.uptime()) });
    }

    if (pathname === '/api/menu' && method === 'GET') {
      const menu = readJson(MENU_FILE, { categories: [] });
      return sendJson(res, 200, menu);
    }

    if (pathname === '/api/reservations' && method === 'POST') {
      if (tooMany(ip, 12, 10 * 60 * 1000)) {
        return sendJson(res, 429, { ok: false, errors: { form: { en: 'Too many requests. Try again later.', ar: 'محاولات كتير، جربي بعد شوية.' } } });
      }
      const body = await readBody(req);
      const { errors, value } = validateBooking(body);
      if (Object.keys(errors).length) return sendJson(res, 400, { ok: false, errors });

      const bookings = readJson(BOOKINGS_FILE, []);
      const booking = {
        id: newId('res'),
        createdAt: new Date().toISOString(),
        status: 'new',
        name: value.name,
        phone: value.phone,
        date: value.date,
        guests: value.guests,
        note: value.note
      };
      bookings.unshift(booking);
      writeJson(BOOKINGS_FILE, bookings);
      console.log('[booking]', booking.id, booking.name, booking.date, booking.guests + ' guests');
      return sendJson(res, 201, { ok: true, id: booking.id });
    }

    /* --- admin API --- */

    if (pathname === '/api/reservations' && method === 'GET') {
      if (!isAdmin(req, url)) return sendJson(res, 401, { ok: false, error: 'unauthorized' });
      const bookings = readJson(BOOKINGS_FILE, []);
      return sendJson(res, 200, { ok: true, count: bookings.length, reservations: bookings });
    }

    const match = pathname.match(/^\/api\/reservations\/([A-Za-z0-9-]+)$/);
    if (match) {
      if (!isAdmin(req, url)) return sendJson(res, 401, { ok: false, error: 'unauthorized' });
      const id = match[1];
      const bookings = readJson(BOOKINGS_FILE, []);
      const index = bookings.findIndex((b) => b.id === id);
      if (index === -1) return sendJson(res, 404, { ok: false, error: 'not-found' });

      if (method === 'PATCH') {
        const body = await readBody(req);
        const status = clean(body.status, 20);
        if (!STATUSES.includes(status)) return sendJson(res, 400, { ok: false, error: 'bad-status' });
        bookings[index].status = status;
        bookings[index].updatedAt = new Date().toISOString();
        writeJson(BOOKINGS_FILE, bookings);
        return sendJson(res, 200, { ok: true, reservation: bookings[index] });
      }

      if (method === 'DELETE') {
        bookings.splice(index, 1);
        writeJson(BOOKINGS_FILE, bookings);
        return sendJson(res, 200, { ok: true });
      }
    }

    if (pathname === '/api/reservations.csv' && method === 'GET') {
      if (!isAdmin(req, url)) return sendText(res, 401, 'unauthorized');
      const bookings = readJson(BOOKINGS_FILE, []);
      const head = ['id', 'createdAt', 'status', 'name', 'phone', 'date', 'guests', 'note'];
      const lines = [head.join(',')].concat(
        bookings.map((b) => head.map((k) => csvCell(b[k])).join(','))
      );
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="reservations.csv"'
      });
      return res.end('\ufeff' + lines.join('\r\n'));
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { ok: false, error: 'not-found' });
    }

    /* --- the website itself --- */
    return serveStatic(res, pathname);
  } catch (err) {
    if (err.message === 'too-large') return sendJson(res, 413, { ok: false, error: 'too-large' });
    if (err.message === 'bad-json') return sendJson(res, 400, { ok: false, error: 'bad-json' });
    console.error('[error]', err);
    return sendJson(res, 500, { ok: false, error: 'server-error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  Sofra Zaman server v' + VERSION);
  console.log('  Site:  http://localhost:' + PORT);
  console.log('  Admin: http://localhost:' + PORT + '/admin.html');
  console.log('  Stop:  Ctrl+C');
  console.log('');
});

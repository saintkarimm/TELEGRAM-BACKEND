const http = require('http');
const https = require('https');

const BOT_TOKEN = process.env.BOT_TOKEN || '';
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID || '';
const PORT = process.env.PORT || 3000;

function sendTelegramMessage(text, cb) {
  const data = JSON.stringify({ chat_id: ADMIN_CHAT_ID, text });
  const options = {
    hostname: 'api.telegram.org',
    path: '/bot' + BOT_TOKEN + '/sendMessage',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data)
    }
  };
  const req = https.request(options, (res) => {
    let body = '';
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => {
      try { cb(null, JSON.parse(body)); } catch (e) { cb(e); }
    });
  });
  req.on('error', (e) => cb(e));
  req.write(data);
  req.end();
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method === 'POST' && req.url === '/api/register') {
    if (!BOT_TOKEN || !ADMIN_CHAT_ID) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'server_not_configured' }));
      return;
    }
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const username = payload.username || '';
        const profile = payload.profile || {};
        if (!username || !profile || !profile.email) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'invalid_payload' }));
          return;
        }
        const text =
          'New user\n' +
          'Username: ' + username + '\n' +
          'Name: ' + (profile.name || '') + '\n' +
          'Age: ' + (profile.age || '') + '\n' +
          'Phone: ' + (profile.phone || '') + '\n' +
          'Email: ' + (profile.email || '') + '\n' +
          'Country: ' + (profile.country || '');
        sendTelegramMessage(text, (err, data) => {
          res.setHeader('Content-Type', 'application/json');
          if (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: 'network_error' }));
            return;
          }
          if (!data || data.ok !== true) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: 'telegram_error', detail: data || null }));
            return;
          }
          res.end(JSON.stringify({ ok: true }));
        });
      } catch (e) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'invalid_json' }));
      }
    });
    return;
  }
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'not_found' }));
});

server.listen(PORT, () => {
  console.log('server');
});

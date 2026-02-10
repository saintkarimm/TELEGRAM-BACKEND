module.exports = async function (req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  const BOT_TOKEN = process.env.BOT_TOKEN || '';
  const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID || '';
  if (!BOT_TOKEN || !ADMIN_CHAT_ID) {
    res.status(500).json({ error: 'server_not_configured' });
    return;
  }
  let payload = req.body;
  if (!payload || typeof payload !== 'object') {
    try {
      const raw = await new Promise((resolve, reject) => {
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => resolve(body));
        req.on('error', reject);
      });
      payload = JSON.parse(raw || '{}');
    } catch (e) {
      res.status(400).json({ error: 'invalid_json' });
      return;
    }
  }
  const username = payload.username || '';
  const profile = payload.profile || {};
  if (!username || !profile || !profile.email) {
    res.status(400).json({ error: 'invalid_payload' });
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
  try {
    const tgRes = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: ADMIN_CHAT_ID, text })
    });
    const data = await tgRes.json();
    if (!data || data.ok !== true) {
      res.status(500).json({ error: 'telegram_error', detail: data || null });
      return;
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'network_error' });
  }
};

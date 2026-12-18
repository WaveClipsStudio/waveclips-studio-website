// Sends a Telegram alert to Ram when the free-sample form is submitted.
// Bot token and chat id live in Vercel environment variables
// (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID) — never in this public code.

const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const allowedServices = new Set([
  'Social media account management',
  'Thumbnail design',
  'Script writing',
  'Title & caption writing',
  '30-day content calendar',
  'Google / YouTube / Facebook ads',
  'Website for my business',
  'App for my shop / business',
  'Video editing — Reels & Shorts',
  'January Season Pack',
  'Hindi Podcast Clipping Pack',
  'WhatsApp Business setup + catalog',
  'Google Business Profile setup',
  'Menu / price-list design',
  'AI product photos',
  'Resume + LinkedIn profile',
  'Birthday / anniversary video',
  'Invitation video & card',
  'Logo design',
  'Excel / sheet accounts system',
  'Online order form setup',
  'Gaming thumbnail',
  'Gameplay to Shorts',
  'Gaming montage video',
  'Gaming channel setup',
  'Gaming logo',
  'Gaming title, tags & description',
  'Gaming channel management',
  'Something else',
]);

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function isRateLimited(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '');
  const ip = forwarded.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  attempts.set(ip, recent);

  if (attempts.size > 1000) {
    for (const [key, times] of attempts) {
      if (!times.some((time) => now - time < WINDOW_MS)) attempts.delete(key);
    }
  }

  return recent.length > MAX_ATTEMPTS;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false });
  }

  if (!String(req.headers['content-type'] || '').includes('application/json')) {
    return res.status(415).json({ ok: false });
  }

  if (isRateLimited(req)) {
    return res.status(429).json({ ok: false });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(200).json({ ok: false, reason: 'not configured' });
  }

  const d = req.body || {};

  // Hidden honeypot field: real visitors leave it empty, many bots fill it.
  if (clean(d._honey, 100)) {
    return res.status(200).json({ ok: true });
  }

  const name = clean(d.name, 100);
  const contact = clean(d.contact, 150);
  const service = clean(d.service, 100);
  const link = clean(d.link, 300);
  const message = clean(d.message, 1000);

  if (!name || !contact || !allowedServices.has(service)) {
    return res.status(400).json({ ok: false });
  }

  const text =
    '🔔 New free sample request — WaveClips Studio\n' +
    'Name: ' + name + '\n' +
    'Contact: ' + contact + '\n' +
    'Service: ' + service + '\n' +
    'Link: ' + link + '\n' +
    'Message: ' + message;

  try {
    const r = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    return res.status(200).json({ ok: r.ok });
  } catch (e) {
    return res.status(200).json({ ok: false });
  }
}

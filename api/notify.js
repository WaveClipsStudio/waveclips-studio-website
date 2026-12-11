// Sends a WhatsApp alert to Ram when the free-sample form is submitted.
// Phone number and API key live in Vercel environment variables
// (WHATSAPP_PHONE, CALLMEBOT_APIKEY) — never in this public code.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false });
  }
  const phone = process.env.WHATSAPP_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) {
    return res.status(200).json({ ok: false, reason: 'not configured' });
  }
  const d = req.body || {};
  const clean = (v) => String(v || '').slice(0, 300);
  const text =
    'New free sample request — WaveClips Studio\n' +
    'Name: ' + clean(d.name) + '\n' +
    'Contact: ' + clean(d.contact) + '\n' +
    'Service: ' + clean(d.service) + '\n' +
    'Link: ' + clean(d.link) + '\n' +
    'Message: ' + clean(d.message);
  try {
    const url =
      'https://api.callmebot.com/whatsapp.php?phone=' +
      encodeURIComponent(phone) +
      '&text=' +
      encodeURIComponent(text) +
      '&apikey=' +
      encodeURIComponent(apikey);
    const r = await fetch(url);
    return res.status(200).json({ ok: r.ok });
  } catch (e) {
    return res.status(200).json({ ok: false });
  }
}

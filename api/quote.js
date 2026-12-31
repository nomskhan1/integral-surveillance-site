// Receives the quote form on /contact and emails it through Resend.
// Needs RESEND_API_KEY in the Vercel project's environment variables.
// Optional: QUOTE_TO (who receives requests) and QUOTE_FROM (a sender on a domain verified in Resend).

const SERVICES = {
  cameras: 'Security cameras',
  access: 'Access control',
  networks: 'IT, firewalls & Wi-Fi',
  audio: 'Audio',
  parking: 'Parking software',
  website: 'Website',
};

const line = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

module.exports = async (req, res) => {
  const wantsPage = String(req.headers.accept || '').includes('text/html');
  const reply = (status, body) => {
    if (!wantsPage) return res.status(status).json(body);
    if (body.ok) {
      res.setHeader('Location', '/contact?sent=1#quote');
      return res.status(303).end();
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(status).send(body.error);
  };

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405, { error: 'Method not allowed.' });
  }

  const origin = req.headers.origin;
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch (e) { /* not a web address */ }
    if (host !== req.headers.host) return reply(403, { error: 'Please use the form on our website.' });
  }

  let b;
  try { b = req.body || {}; } catch (e) { return reply(400, { error: 'We could not read that request.' }); }
  if (line(b.hp_field, 10)) return reply(200, { ok: true }); // filled in only by bots

  const name = line(b.name, 100);
  const phone = line(b.phone, 40);
  const email = line(b.email, 150);
  if (!name) return reply(400, { error: 'Please enter your name.' });
  if (phone.replace(/\D/g, '').length < 10) return reply(400, { error: 'Please enter a phone number with area code.' });
  if (email && !/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(email)) return reply(400, { error: 'Please check your email address.' });

  const services = [].concat(b.services || [])
    .map((s) => (Object.prototype.hasOwnProperty.call(SERVICES, s) ? SERVICES[s] : ''))
    .filter(Boolean);
  const details = String(b.details == null ? '' : b.details).trim().slice(0, 2000);

  const text = [
    'New quote request from the website',
    '',
    'Name: ' + name,
    'Phone: ' + phone,
    'Email: ' + (email || 'not given'),
    'Best time to call: ' + (line(b.best_time, 40) || 'not given'),
    'Property type: ' + (line(b.property_type, 40) || 'not given'),
    'Address: ' + (line(b.address, 200) || 'not given'),
    'Needs: ' + (services.join(', ') || 'not given'),
    '',
    'Details:',
    details || 'none',
  ].join('\n');

  if (!process.env.RESEND_API_KEY) {
    console.error('Quote form: RESEND_API_KEY is not set');
    return reply(503, { error: 'The form is not available right now.' });
  }

  const message = {
    from: process.env.QUOTE_FROM || 'Integral Website <quotes@integralsurveillancellc.com>',
    to: [process.env.QUOTE_TO || 'info@integralsurveillancellc.com'],
    subject: 'Quote request: ' + name + (services.length ? ' (' + services.join(', ') + ')' : ''),
    text,
  };
  if (email) message.reply_to = email;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error('Resend answered ' + r.status + ': ' + (await r.text()).slice(0, 300));
  } catch (e) {
    console.error('Quote form:', e.message);
    return reply(502, { error: 'We could not send your request.' });
  }
  return reply(200, { ok: true });
};

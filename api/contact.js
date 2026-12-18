// Website contact form: emails each inquiry to the office through Resend.
//
// Settings (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY      Resend API key (keep it Secret)
//   CONTACT_TO_EMAIL    inbox that receives inquiries, e.g. info@integralsurveillancellc.com
//   CONTACT_FROM_EMAIL  sender on a domain verified in Resend,
//                       e.g. Integral Surveillance Website <website@integralsurveillancellc.com>
//   CONTACT_SEND_CONFIRMATION  "true" to also email the visitor a short "we got it" note
//                              (needs CONTACT_FROM_EMAIL on a verified domain)

const MAX = { name: 100, company: 150, email: 200, phone: 40, interest: 60, message: 5000 };
const INTERESTS = ['Security cameras', 'Smart camera features', 'Networks or network security', 'Audio', 'Parking software', 'Website', 'Not sure yet'];

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function clean(v, max) {
  return String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim().slice(0, max);
}
function oneLine(v) {
  return v.replace(/[\r\n]+/g, ' ');
}

async function send(key, payload) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const detail = await r.text().catch(() => '');
    throw new Error(`Resend ${r.status}: ${detail.slice(0, 300)}`);
  }
  return r.json();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  // Spam traps: a hidden field people never fill, and a minimum time on the page.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });
  const started = Number(body.started) || 0;
  if (started && Date.now() - started < 3000) return res.status(200).json({ ok: true });

  const f = {};
  for (const k of Object.keys(MAX)) f[k] = clean(body[k], MAX[k]);
  f.name = oneLine(f.name); f.company = oneLine(f.company); f.email = oneLine(f.email); f.phone = oneLine(f.phone);
  if (!INTERESTS.includes(f.interest)) f.interest = 'Not sure yet';

  if (!f.name || !f.message || (!f.email && !f.phone)) {
    return res.status(400).json({ ok: false, error: 'Please add your name, a message, and an email or phone number.' });
  }
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) {
    return res.status(400).json({ ok: false, error: 'Please check your email address.' });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!key || !to || !from) {
    console.error('Contact form is not configured: missing RESEND_API_KEY, CONTACT_TO_EMAIL or CONTACT_FROM_EMAIL');
    return res.status(503).json({ ok: false, error: 'not_configured' });
  }

  const rows = [
    ['Name', f.name], ['Property or company', f.company], ['Email', f.email], ['Phone', f.phone], ['Interested in', f.interest],
  ].filter(([, v]) => v);
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;color:#0B1220">
<h2 style="margin:0 0 4px;font-size:20px">New website inquiry</h2>
<p style="margin:0 0 18px;color:#5B6474;font-size:14px">From the contact form on integralsurveillancellc.com</p>
<table style="border-collapse:collapse;width:100%;font-size:15px">${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;color:#5B6474;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;font-weight:600">${esc(v)}</td></tr>`).join('')}</table>
<div style="margin-top:18px;padding:16px;background:#F5F7FA;border:1px solid #E4E8EE;border-radius:10px;font-size:15px;line-height:1.55;white-space:pre-wrap">${esc(f.message)}</div>
${f.email ? '<p style="margin-top:18px;color:#5B6474;font-size:13px">Reply to this email to answer them directly.</p>' : ''}
</div>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nMessage:\n${f.message}\n`;

  try {
    const payload = {
      from,
      to: to.split(',').map((s) => s.trim()).filter(Boolean),
      subject: `Website inquiry: ${f.interest} – ${f.name}${f.company ? ` (${f.company})` : ''}`,
      html,
      text,
    };
    if (f.email) payload.reply_to = f.email;
    await send(key, payload);
  } catch (e) {
    console.error('Contact form send failed:', e.message);
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }

  if (f.email && process.env.CONTACT_SEND_CONFIRMATION === 'true') {
    try {
      await send(key, {
        from,
        to: [f.email],
        reply_to: to.split(',')[0].trim(),
        subject: 'We got your message – Integral Surveillance Solutions',
        text: `Hi ${f.name},\n\nThanks for contacting Integral Surveillance Solutions. We got your message and will reply within one business day.\n\nIf it's urgent, call us at 773-443-6694.\n\nIntegral Surveillance Solutions LLC\nNiles, IL\n`,
      });
    } catch (e) {
      console.error('Confirmation email failed:', e.message);
    }
  }

  return res.status(200).json({ ok: true });
};

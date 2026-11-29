import nodemailer from 'nodemailer';

export function emailMarkup(code, recipient = '', category = '') {
  const digits = String(code).replace(/\D/g, '').slice(0, 6);
  const link = `https://tierlist.sk/#login_code=${digits}&login_email=${encodeURIComponent(recipient)}${category ? `&continue=${encodeURIComponent(category)}` : ''}`;
  return `<!doctype html><html lang="sk"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head><body style="margin:0;padding:0;background:#0b1d16;color:#f7f1e7;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1d16"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#153728;border:1px solid #365a46;border-radius:16px"><tr><td align="center" style="padding:32px 24px 40px"><table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 28px"><tr><td><img src="https://tierlist.sk/favicon-camera.png" width="42" height="42" alt="" style="display:block;width:42px;height:42px;background:#fff;border-radius:9px"></td><td style="padding-left:12px;color:#e3be69;font-size:13px;font-weight:700;letter-spacing:1px">Vianočný tier list</td></tr></table><h1 style="margin:0 0 26px;color:#f7f1e7;font-family:Georgia,serif;font-size:30px;line-height:1.15">Tvoj kód na prihlásenie</h1><p style="margin:0 0 22px;color:#f7f1e7;font-size:38px;font-weight:700;letter-spacing:8px;line-height:1.2">${digits}</p><p style="margin:0 0 18px;color:#b9cbbd;font-size:14px;line-height:1.4">Skopíruj kód alebo</p><table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#d65f6b" style="border-radius:9px"><a href="${link}" style="display:inline-block;padding:14px 28px;color:#fff;text-decoration:none;font-size:15px;font-weight:700">Klikni sem</a></td></tr></table></td></tr></table></td></tr></table></body></html>`;
}

export async function sendLoginEmail(env, recipient, code, category = '') {
  if (!env.GMAIL_CLIENT_ID || !env.GMAIL_CLIENT_SECRET || !env.GMAIL_REFRESH_TOKEN) throw new Error('Gmail API is not configured');
  const transporter = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const { message } = await transporter.sendMail({ from: 'Vianočný tier list <truecodes.dev@gmail.com>', to: { address: recipient }, subject: 'Tvoj kód na prihlásenie', text: `Tvoj kód na prihlásenie\n\n${code}\n\nSkopíruj kód alebo klikni sem:\nhttps://tierlist.sk/#login_code=${code}&login_email=${encodeURIComponent(recipient)}${category ? `&continue=${encodeURIComponent(category)}` : ''}`, html: emailMarkup(code, recipient, category) });
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GMAIL_CLIENT_ID, client_secret: env.GMAIL_CLIENT_SECRET, refresh_token: env.GMAIL_REFRESH_TOKEN, grant_type: 'refresh_token' }),
  });
  if (!tokenResponse.ok) throw new Error(`Gmail token request failed (${tokenResponse.status})`);
  const { access_token: accessToken } = await tokenResponse.json();
  if (!accessToken) throw new Error('Gmail access token missing');
  const sendResponse = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({ raw: message.toString('base64url') }),
  });
  if (!sendResponse.ok) throw new Error(`Gmail send failed (${sendResponse.status})`);
}

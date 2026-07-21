// /api/notify-seller.js
// Vercel serverless function — sends the seller an automatic WhatsApp
// message via Twilio whenever a new order is placed on Campus Vendors.
//
// REQUIRED Vercel environment variables (set in Vercel dashboard → Settings → Environment Variables):
//   TWILIO_ACCOUNT_SID   - from your Twilio console
//   TWILIO_AUTH_TOKEN    - from your Twilio console
//   TWILIO_WHATSAPP_FROM - e.g. "whatsapp:+14155238886" (sandbox) or your approved sender
//   NOTIFY_SECRET        - any random string you make up, e.g. "cv_9f3k2..."
//                           (stops randoms from spamming your Twilio account)

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Simple shared-secret check so this endpoint can't be abused by strangers
  const secret = req.headers['x-notify-secret'];
  if (!secret || secret !== process.env.NOTIFY_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { sellerWhatsapp, itemTitle, buyerName, deposit, quantity } = req.body || {};

  if (!sellerWhatsapp || !itemTitle || !buyerName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Normalize seller number to E.164-ish format (South African numbers)
  let digits = sellerWhatsapp.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = '27' + digits.slice(1);
  if (!digits.startsWith('27')) digits = '27' + digits;

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !fromNumber) {
    return res.status(500).json({ error: 'Server not configured (missing Twilio env vars)' });
  }

  const qty = quantity && quantity > 1 ? ` x${quantity}` : '';
  const messageBody =
    `🛒 New Campus Vendors order!\n\n` +
    `Item: ${itemTitle}${qty}\n` +
    `Buyer: ${buyerName}\n` +
    `Deposit paid: R${deposit}\n\n` +
    `Open your seller dashboard to confirm and arrange collection.`;

  try {
    const twilioRes = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: fromNumber,
          To: `whatsapp:+${digits}`,
          Body: messageBody,
        }),
      }
    );

    const data = await twilioRes.json();

    if (!twilioRes.ok) {
      console.error('Twilio error:', data);
      return res.status(502).json({ error: 'Twilio failed to send', details: data });
    }

    return res.status(200).json({ success: true, sid: data.sid });
  } catch (err) {
    console.error('notify-seller error:', err);
    return res.status(500).json({ error: 'Internal error' });
  }
}

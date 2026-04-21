const Stripe = require('stripe');

// Required: disable body parsing so we can read the raw body for signature verification
module.exports.config = {
  api: {
    bodyParser: false,
  },
};

async function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function sendDownloadEmail(customerEmail, downloadUrl) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Prompts IA <ventas@tu-dominio.com>',
      to: [customerEmail],
      subject: 'Tu pack de prompts',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #1a1a1a;">¡Gracias por tu compra!</h1>
          <p style="color: #444; font-size: 16px; line-height: 1.6;">
            Tu pack de prompts de IA en español está listo para descargar.
            Haz clic en el botón de abajo para obtener tu archivo PDF.
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a
              href="${downloadUrl}"
              style="
                background-color: #6366f1;
                color: #ffffff;
                padding: 14px 28px;
                border-radius: 8px;
                text-decoration: none;
                font-size: 16px;
                font-weight: bold;
                display: inline-block;
              "
            >
              Descargar mi pack de prompts
            </a>
          </div>
          <p style="color: #888; font-size: 13px;">
            Si el botón no funciona, copia y pega este enlace en tu navegador:<br/>
            <a href="${downloadUrl}" style="color: #6366f1;">${downloadUrl}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #aaa; font-size: 12px;">
            Si tienes alguna duda, responde a este correo y te ayudamos encantados.
          </p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend API error ${response.status}: ${body}`);
  }

  return response.json();
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method Not Allowed');
  }

  const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
  const sig = req.headers['stripe-signature'];

  let event;
  let rawBody;

  try {
    rawBody = await getRawBody(req);
    event = stripe.webhooks.constructEvent(
      rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    // Return 400 so Stripe knows the signature was invalid (not a processing error)
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const customerEmail = session.customer_details?.email || session.customer_email;

    if (customerEmail) {
      try {
        await sendDownloadEmail(customerEmail, process.env.PRODUCT_DOWNLOAD_URL);
        console.log(`Download email sent to ${customerEmail}`);
      } catch (err) {
        // Log internally but still return 200 to avoid Stripe retries
        console.error('Failed to send download email:', err.message);
      }
    } else {
      console.error('No customer email found in session:', session.id);
    }
  }

  // Always return 200 to acknowledge receipt of the event
  return res.status(200).json({ received: true });
};

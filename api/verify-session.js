const Stripe = require('stripe');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { session_id } = req.query;

  if (!session_id) {
    return res.status(400).json({ valid: false, error: 'Missing session_id' });
  }

  const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

  try {
    const session = await stripe.checkout.sessions.retrieve(session_id);
    const isPaid = session.payment_status === 'paid';
    const email = session.customer_details?.email || session.customer_email || null;

    return res.status(200).json({ valid: isPaid, email });
  } catch (err) {
    console.error('Session retrieval error:', err.message);
    return res.status(200).json({ valid: false, email: null });
  }
};

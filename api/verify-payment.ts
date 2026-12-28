import crypto from 'crypto';

/**
 * Vercel Serverless Function: POST /api/verify-payment
 * Verifies Razorpay HMAC-SHA256 signature on the server before marking a booking paid.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(503).json({ error: 'Razorpay secret not configured' });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing payment verification fields' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const verified = expectedSignature === razorpay_signature;
    if (!verified) {
      return res.status(400).json({ verified: false, error: 'Invalid payment signature' });
    }

    return res.status(200).json({ verified: true, paymentId: razorpay_payment_id });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Verification failed' });
  }
}

import Stripe from 'stripe';
import { config } from '../config/index.js';
import { createPaymentIntentForBooking, processPaymentSuccessEvent } from '../services/payment.service.js';

let stripeClient = null;
if (config.stripeSecretKey && !config.stripeSecretKey.includes('demo')) {
  try {
    stripeClient = new Stripe(config.stripeSecretKey, { apiVersion: '2023-10-16' });
  } catch (e) {
    console.warn('[PaymentController] Stripe client setup:', e.message);
  }
}

export async function createIntent(req, res, next) {
  try {
    const { bookingId } = req.body;
    const result = await createPaymentIntentForBooking({
      bookingId,
      guestId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function simulatePaymentSuccess(req, res, next) {
  try {
    const { bookingId, paymentIntentId } = req.body;
    const eventId = `evt_sim_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    const result = await processPaymentSuccessEvent({
      eventId,
      paymentIntentId: paymentIntentId || `pi_sim_${Date.now()}`,
      bookingId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleStripeWebhook(req, res, next) {
  const sig = req.headers['stripe-signature'];
  let event = null;

  try {
    if (stripeClient && config.stripeWebhookSecret && !config.stripeWebhookSecret.includes('demo')) {
      event = stripeClient.webhooks.constructEvent(req.rawBody || req.body, sig, config.stripeWebhookSecret);
    } else {
      // In development or test environments, parse direct payload
      event = req.body;
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data?.object || event.payload;
      await processPaymentSuccessEvent({
        eventId: event.id || `evt_${Date.now()}`,
        paymentIntentId: paymentIntent.id,
        bookingId: paymentIntent.metadata?.bookingId,
        amount: paymentIntent.amount,
      });
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[StripeWebhook] Webhook error:', err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }
}

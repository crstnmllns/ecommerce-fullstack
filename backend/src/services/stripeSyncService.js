import Stripe from 'stripe';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import StripeEvent from '../models/StripeEvent.js';
import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';

const getStripeClient = () => {
  if (!config.stripeSecretKey) {
    throw new HttpError(503, 'Stripe no está configurado en el servidor.', { expose: true });
  }
  return new Stripe(config.stripeSecretKey);
};

const getOrderId = (session) =>
  session.metadata?.orderId
  || session.client_reference_id
  || null;

export const syncHistoricalStripeData = async ({
  stripeClient,
  orderModel = Order,
  eventModel = StripeEvent
} = {}) => {
  const stripe = stripeClient || getStripeClient();
  const result = {
    sessionsReviewed: 0,
    sessionsMatched: 0,
    sessionsUnmatched: 0,
    refundsReviewed: 0,
    refundsMatched: 0
  };

  let hasMore = true;
  let startingAfter;
  const sessionIds = new Set();

  while (hasMore && result.sessionsReviewed < 1000) {
    const page = await stripe.checkout.sessions.list({
      limit: 100,
      ...(startingAfter ? { starting_after: startingAfter } : {})
    });

    for (const session of page.data) {
      if (sessionIds.has(session.id)) continue;
      sessionIds.add(session.id);
      result.sessionsReviewed += 1;

      const rawOrderId = getOrderId(session);
      let order = null;
      if (mongoose.Types.ObjectId.isValid(rawOrderId)) {
        order = await orderModel.findById(rawOrderId);
      }
      if (!order) {
        order = await orderModel.findOne({ stripeSessionId: session.id });
      }
      if (!order) {
        result.sessionsUnmatched += 1;
        continue;
      }

      const isPaid = session.payment_status === 'paid';
      const updates = {
        stripeSessionId: session.id,
        stripePaymentIntentId: typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id,
        currency: (session.currency || order.currency || 'clp').toLowerCase(),
        paymentStatus: isPaid ? 'succeeded' : session.status === 'expired' ? 'canceled' : 'processing',
        lastStripeEventAt: new Date()
      };
      if (isPaid && order.status !== 'paid') {
        updates.status = 'paid';
      }
      await orderModel.updateOne({ _id: order._id }, { $set: updates });
      result.sessionsMatched += 1;
    }

    hasMore = page.has_more;
    startingAfter = page.data.at(-1)?.id;
  }

  hasMore = true;
  let refundStartingAfter;
  while (hasMore && result.refundsReviewed < 1000) {
    const page = await stripe.refunds.list({
      limit: 100,
      ...(refundStartingAfter ? { starting_after: refundStartingAfter } : {})
    });

    for (const refund of page.data) {
      result.refundsReviewed += 1;
      const paymentIntentId = refund.payment_intent;
      if (!paymentIntentId) continue;
      const order = await orderModel.findOne({ stripePaymentIntentId: paymentIntentId });
      if (!order) continue;

      const refundedAmount = await refundServiceAmount({
        stripe,
        chargeId: refund.charge,
        paymentIntentId,
        fallback: Number(refund.amount || 0)
      });
      const refundStatus = refundedAmount >= order.totalAmount
        ? 'refunded'
        : refundedAmount > 0
          ? 'partial'
          : 'none';
      await orderModel.updateOne(
        { _id: order._id },
        {
          $set: {
            refundedAmount,
            refundStatus,
            paymentStatus: refundStatus === 'refunded'
              ? 'refunded'
              : refundStatus === 'partial'
                ? 'partially_refunded'
                : 'succeeded',
            lastStripeEventAt: new Date()
          }
        }
      );

      const eventId = `stripe_sync_refund_${refund.id}`;
      const existingEvent = await eventModel.findOne({ eventId });
      if (!existingEvent) {
        await eventModel.create([{
          eventId,
          eventType: 'stripe.sync.refund',
          orderId: order._id,
          status: 'processed',
          processedAt: new Date()
        }]);
      }
      result.refundsMatched += 1;
    }

    hasMore = page.has_more;
    refundStartingAfter = page.data.at(-1)?.id;
  }

  return result;
};

const refundServiceAmount = async ({ stripe, chargeId, paymentIntentId, fallback }) => {
  if (paymentIntentId) {
    try {
      const chargeList = await stripe.charges.list({
        payment_intent: paymentIntentId,
        limit: 100
      });
      const amountRefunded = chargeList.data.reduce(
        (total, charge) => total + Number(charge.amount_refunded || 0),
        0
      );
      if (amountRefunded > 0) return amountRefunded;
    } catch {
      // Keep the refund amount fallback below.
    }
  }
  if (chargeId) {
    try {
      const charge = await stripe.charges.retrieve(chargeId);
      if (charge.amount_refunded > 0) return Number(charge.amount_refunded);
    } catch {
      // Keep the refund amount fallback below.
    }
  }
  return fallback;
};

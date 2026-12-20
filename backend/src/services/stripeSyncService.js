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

const isDuplicateKeyError = (error) => error?.code === 11000;

const recordSyncEvent = async ({ eventModel, eventId, eventType, orderId }) => {
  const existing = await eventModel.findOne({ eventId });
  if (existing) return;
  try {
    await eventModel.create([{
      eventId,
      eventType,
      orderId,
      status: 'processed',
      processedAt: new Date()
    }]);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }
};

const refundServiceAmount = async ({ stripe, chargeIds, paymentIntentId, fallback }) => {
  if (paymentIntentId && stripe.charges?.list) {
    try {
      const chargeList = await stripe.charges.list({
        payment_intent: paymentIntentId,
        limit: 100
      });
      const amountRefunded = (chargeList.data || []).reduce(
        (total, charge) => total + Number(charge.amount_refunded || 0),
        0
      );
      if (amountRefunded > 0) return amountRefunded;
    } catch {
      // Se conserva el importe de las cargas individuales.
    }
  }

  if (stripe.charges?.retrieve) {
    let amountRefunded = 0;
    for (const chargeId of chargeIds) {
      try {
        const charge = await stripe.charges.retrieve(chargeId);
        amountRefunded += Number(charge?.amount_refunded || 0);
      } catch {
        // Una carga inaccesible no invalida las demás.
      }
    }
    if (amountRefunded > 0) return amountRefunded;
  }

  return Number.isFinite(fallback) && fallback > 0 ? fallback : 0;
};

export const syncHistoricalStripeData = async ({
  stripeClient,
  orderModel = Order,
  eventModel = StripeEvent,
  maxSessions = 1000,
  maxRefunds = 1000
} = {}) => {
  const stripe = stripeClient || getStripeClient();
  const result = {
    sessionsReviewed: 0,
    sessionsMatched: 0,
    sessionsUnmatched: 0,
    sessionsConflicts: 0,
    refundsReviewed: 0,
    refundsMatched: 0,
    sessionsHasMore: false,
    refundsHasMore: false,
    hasMore: false,
    sessionsCursor: null,
    refundsCursor: null
  };

  let hasMore = true;
  let startingAfter;
  const sessionIds = new Set();

  while (hasMore && result.sessionsReviewed < maxSessions) {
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
      const amountMatches = session.amount_total === Number(order.totalAmount);
      const currencyMatches = String(session.currency || '').toLowerCase()
        === String(order.currency || 'CLP').toLowerCase();
      const canMarkPaid = isPaid && amountMatches && currencyMatches;

      const updates = {
        stripeSessionId: session.id,
        stripePaymentIntentId: typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id,
        currency: order.currency || 'CLP',
        paymentStatus: canMarkPaid
          ? 'succeeded'
          : isPaid
            ? 'processing'
            : session.status === 'expired'
              ? 'canceled'
              : order.paymentStatus,
        lastStripeEventAt: new Date()
      };
      if (canMarkPaid && order.status === 'pending') {
        updates.status = 'paid';
        updates.inventoryStatus = order.inventoryStatus === 'not_applied'
          ? 'conflict'
          : order.inventoryStatus;
      } else if (isPaid && !canMarkPaid) {
        result.sessionsConflicts += 1;
      }

      await orderModel.updateOne({ _id: order._id }, { $set: updates }, { runValidators: true });
      await recordSyncEvent({
        eventModel,
        eventId: `stripe_sync_session_${session.id}`,
        eventType: 'stripe.sync.session',
        orderId: order._id
      });
      result.sessionsMatched += 1;
    }

    hasMore = page.has_more;
    startingAfter = page.data.at(-1)?.id;
  }

  result.sessionsCursor = startingAfter || null;
  result.sessionsHasMore = hasMore;

  hasMore = true;
  let refundStartingAfter;
  const refundGroups = new Map();

  while (hasMore && result.refundsReviewed < maxRefunds) {
    const page = await stripe.refunds.list({
      limit: 100,
      ...(refundStartingAfter ? { starting_after: refundStartingAfter } : {})
    });

    for (const refund of page.data) {
      result.refundsReviewed += 1;
      const paymentIntentId = refund.payment_intent;
      if (!paymentIntentId) continue;

      if (!refundGroups.has(paymentIntentId)) {
        refundGroups.set(paymentIntentId, { ids: [], charges: new Set(), fallback: 0 });
      }
      const group = refundGroups.get(paymentIntentId);
      group.ids.push(refund.id);
      if (refund.charge) group.charges.add(refund.charge);
      group.fallback += Number(refund.amount || 0);
    }

    hasMore = page.has_more;
    refundStartingAfter = page.data.at(-1)?.id;
  }

  result.refundsCursor = refundStartingAfter || null;
  result.refundsHasMore = hasMore;

  for (const [paymentIntentId, group] of refundGroups) {
    const order = await orderModel.findOne({ stripePaymentIntentId: paymentIntentId });
    if (!order) continue;

    const totalAmount = Number(order.totalAmount);
    const computed = await refundServiceAmount({
      stripe,
      chargeIds: [...group.charges],
      paymentIntentId,
      fallback: group.fallback
    });
    const refundedAmount = Math.min(Math.max(Number(order.refundedAmount || 0), computed), totalAmount);
    if (refundedAmount <= 0) {
      result.refundsMatched += group.ids.length;
      continue;
    }

    const refundStatus = refundedAmount >= totalAmount
      ? 'refunded'
      : refundedAmount > 0
        ? 'partial'
        : 'none';
    await orderModel.updateOne(
      { _id: order._id },
      {
        $set: {
          refundedAmount,
          netAmount: Math.max(totalAmount - refundedAmount, 0),
          refundStatus,
          paymentStatus: refundStatus === 'refunded'
            ? 'refunded'
            : 'partially_refunded',
          lastStripeEventAt: new Date()
        }
      },
      { runValidators: true }
    );

    for (const refundId of group.ids) {
      await recordSyncEvent({
        eventModel,
        eventId: `stripe_sync_refund_${refundId}`,
        eventType: 'stripe.sync.refund',
        orderId: order._id
      });
    }
    result.refundsMatched += group.ids.length;
  }

  result.hasMore = result.sessionsHasMore || result.refundsHasMore;
  return result;
};

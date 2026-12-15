import Order from '../models/Order.js';
import { HttpError } from '../errors/HttpError.js';

export const getStatus = async (orderId) => {
  const order = await Order.findById(orderId);
  if (!order) throw new HttpError(404, 'Pedido no encontrado.');

  return {
    status: order.status,
    inventoryStatus: order.inventoryStatus
  };
};

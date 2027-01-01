import { getUserOrders } from '../services/orderService.js';

export const listUserOrders = async (req, res, next) => {
  try {
    const result = await getUserOrders(req.user.id, req.validatedQuery);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

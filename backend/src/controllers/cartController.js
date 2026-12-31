import { clearCartService, getCartService, updateCartService } from '../services/cartService.js';

export const getCart = async (req, res, next) => {
  try {
    const cart = await getCartService(req.user.id);
    res.json(cart);
  } catch (error) {
    next(error);
  }
};

export const updateCart = async (req, res, next) => {
  try {
    const cart = await updateCartService(req.user.id, req.body);
    res.json(cart);
  } catch (error) {
    next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    await clearCartService(req.user.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

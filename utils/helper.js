/**
 * Send a success response
 */
const sendSuccess = (res, statusCode = 200, message = 'Success', data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
};

/**
 * Send an error response
 */
const sendError = (res, statusCode = 500, message = 'Server Error') => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

/**
 * Calculate order prices
 */
const calcPrices = (items) => {
  const itemsPrice    = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shippingPrice = itemsPrice > 500 ? 0 : 50;
  const taxPrice      = Number((0.18 * itemsPrice).toFixed(2)); // 18% GST
  const totalPrice    = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));
  return { itemsPrice, shippingPrice, taxPrice, totalPrice };
};

module.exports = { sendSuccess, sendError, calcPrices };
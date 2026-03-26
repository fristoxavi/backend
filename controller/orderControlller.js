const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const { sendSuccess, sendError, calcPrices } = require('../utils/helper');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
  try {
    const { orderItems, shippingAddress, paymentMethod } = req.body;

    if (!orderItems || orderItems.length === 0) {
      return sendError(res, 400, 'No order items provided');
    }

    // Verify stock and get latest prices from DB
    const itemsWithPrices = await Promise.all(
      orderItems.map(async (item) => {
        const product = await Product.findById(item.product);
        if (!product) throw new Error(`Product ${item.product} not found`);
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for "${product.name}"`);
        }
        return {
          product: product._id,
          name:     product.name,
          image:    product.images[0] || '',
          price:    product.discountPrice || product.price,
          quantity: item.quantity,
        };
      })
    );

    const { itemsPrice, shippingPrice, taxPrice, totalPrice } = calcPrices(itemsWithPrices);

    const order = await Order.create({
      user: req.user._id,
      orderItems: itemsWithPrices,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
    });

    // Reduce stock
    await Promise.all(
      itemsWithPrices.map((item) =>
        Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } })
      )
    );

    // Clear user cart after order
    await Cart.findOneAndDelete({ user: req.user._id });

    return sendSuccess(res, 201, 'Order placed successfully', { order });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user's orders
// @route   GET /api/orders/my
// @access  Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Orders fetched', { orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (!order) return sendError(res, 404, 'Order not found');

    // Allow access to owner or admin
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return sendError(res, 403, 'Not authorized to view this order');
    }

    return sendSuccess(res, 200, 'Order fetched', { order });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark order as paid
// @route   PUT /api/orders/:id/pay
// @access  Private
const payOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    order.isPaid    = true;
    order.paidAt    = Date.now();
    order.status    = 'processing';
    order.paymentResult = {
      id:         req.body.id,
      status:     req.body.status,
      updateTime: req.body.update_time,
      email:      req.body.payer?.email_address,
    };

    const updated = await order.save();
    return sendSuccess(res, 200, 'Order marked as paid', { order: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (admin)
// @route   GET /api/orders
// @access  Admin
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'All orders fetched', { orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
// @access  Admin
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    order.status = status;
    if (status === 'delivered') {
      order.isDelivered = true;
      order.deliveredAt = Date.now();
    }

    const updated = await order.save();
    return sendSuccess(res, 200, 'Order status updated', { order: updated });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, getMyOrders, getOrderById, payOrder, getAllOrders, updateOrderStatus };
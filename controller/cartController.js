const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { sendSuccess, sendError } = require('../utils/helper');

// @desc    Get user cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product', 'name images stock');
    if (!cart) return sendSuccess(res, 200, 'Cart is empty', { cart: { items: [], totalPrice: 0 } });
    return sendSuccess(res, 200, 'Cart fetched', { cart });
  } catch (error) {
    next(error);
  }
};

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.isActive) return sendError(res, 404, 'Product not found');
    if (product.stock < quantity)       return sendError(res, 400, 'Not enough stock');

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find((i) => i.product.toString() === productId);

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        product:  product._id,
        quantity,
        price: product.discountPrice || product.price,
      });
    }

    await cart.save();
    return sendSuccess(res, 200, 'Item added to cart', { cart });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/:productId
// @access  Private
const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return sendError(res, 404, 'Cart not found');

    const item = cart.items.find((i) => i.product.toString() === req.params.productId);
    if (!item) return sendError(res, 404, 'Item not in cart');

    if (quantity <= 0) {
      cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    } else {
      item.quantity = quantity;
    }

    await cart.save();
    return sendSuccess(res, 200, 'Cart updated', { cart });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/:productId
// @access  Private
const removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return sendError(res, 404, 'Cart not found');

    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    await cart.save();
    return sendSuccess(res, 200, 'Item removed from cart', { cart });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndDelete({ user: req.user._id });
    return sendSuccess(res, 200, 'Cart cleared');
  } catch (error) {
    next(error);
  }
};

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
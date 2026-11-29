import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { HttpError } from '../middleware/error.js';

function parseQuantity(value, fallback) {
  const qty = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'Quantity must be a positive whole number');
  return qty;
}

async function findProduct(productId) {
  if (!mongoose.isValidObjectId(productId)) throw new HttpError(400, 'Invalid product id');
  const product = await Product.findById(productId);
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
}

// Returns the user's cart with products populated, dropping items whose product was deleted.
export async function getPopulatedCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) return { items: [] };

  const valid = cart.items.filter((i) => i.product);
  if (valid.length !== cart.items.length) {
    cart.items = valid;
    await cart.save();
  }
  return { items: valid.map((i) => ({ product: i.product, quantity: i.quantity })) };
}

export async function getCart(req, res) {
  res.json(await getPopulatedCart(req.user._id));
}

export async function addItem(req, res) {
  const { productId } = req.body || {};
  const quantity = parseQuantity(req.body?.quantity, 1);
  const product = await findProduct(productId);

  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const existing = cart.items.find((i) => i.product.equals(product._id));
  const newQty = (existing?.quantity || 0) + quantity;

  if (newQty > product.stock) {
    throw new HttpError(400, `Only ${product.stock} of "${product.name}" in stock`);
  }

  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity });
  await cart.save();

  res.json(await getPopulatedCart(req.user._id));
}

export async function updateItem(req, res) {
  const quantity = parseQuantity(req.body?.quantity);
  const product = await findProduct(req.params.productId);
  if (quantity > product.stock) {
    throw new HttpError(400, `Only ${product.stock} of "${product.name}" in stock`);
  }

  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => i.product.equals(product._id));
  if (!item) throw new HttpError(404, 'Item not in cart');

  item.quantity = quantity;
  await cart.save();
  res.json(await getPopulatedCart(req.user._id));
}

export async function removeItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.productId)) throw new HttpError(400, 'Invalid product id');
  await Cart.updateOne({ user: req.user._id }, { $pull: { items: { product: req.params.productId } } });
  res.json(await getPopulatedCart(req.user._id));
}

export async function clearCart(req, res) {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json({ items: [] });
}

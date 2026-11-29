import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import { HttpError } from '../middleware/error.js';
import { getPopulatedCart } from './cartController.js';

const FREE_SHIPPING_THRESHOLD = 100;
const SHIPPING_FEE = 10;
const round2 = (n) => Math.round(n * 100) / 100;

const ADDRESS_FIELDS = ['fullName', 'address', 'city', 'postalCode', 'country'];

export async function createOrder(req, res) {
  const addr = req.body?.shippingAddress || {};
  const missing = ADDRESS_FIELDS.filter((f) => !String(addr[f] || '').trim());
  if (missing.length) throw new HttpError(400, `Missing shipping fields: ${missing.join(', ')}`);

  // Items and prices come from the server-side cart, never from the client.
  const { items } = await getPopulatedCart(req.user._id);
  if (!items.length) throw new HttpError(400, 'Your cart is empty');

  // Reserve stock atomically per item; roll back if any item is short.
  const reserved = [];
  for (const { product, quantity } of items) {
    const updated = await Product.findOneAndUpdate(
      { _id: product._id, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } }
    );
    if (!updated) {
      await Promise.all(
        reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.quantity } }))
      );
      throw new HttpError(400, `Not enough stock for "${product.name}"`);
    }
    reserved.push({ id: product._id, quantity });
  }

  const itemsPrice = round2(items.reduce((sum, i) => sum + i.product.price * i.quantity, 0));
  const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  const order = await Order.create({
    user: req.user._id,
    items: items.map(({ product, quantity }) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity,
    })),
    shippingAddress: Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, String(addr[f]).trim()])),
    itemsPrice,
    shippingPrice,
    totalPrice: round2(itemsPrice + shippingPrice),
    isPaid: true, // payment is simulated
    paidAt: new Date(),
    statusHistory: [{ status: 'pending', at: new Date(), by: req.user._id }],
  });

  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.status(201).json({ order });
}

export async function myOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
}

export async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new HttpError(404, 'Order not found');
  if (!req.user.isAdmin && !(order.user && order.user._id.equals(req.user._id))) {
    throw new HttpError(404, 'Order not found');
  }
  // Only admins see who made each status change.
  if (req.user.isAdmin) await order.populate('statusHistory.by', 'name');
  res.json({ order });
}

export async function allOrders(_req, res) {
  const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 });
  res.json({ orders });
}

export async function updateOrderStatus(req, res) {
  const { status } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, `Status must be one of: ${ORDER_STATUSES.join(', ')}`);
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  if (order.status === 'cancelled') throw new HttpError(400, 'Cancelled orders cannot be changed');

  if (status !== order.status) {
    if (status === 'cancelled') {
      // Return reserved stock to inventory.
      await Promise.all(
        order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } }))
      );
    }

    order.status = status;
    order.statusHistory.push({ status, at: new Date(), by: req.user._id });
    await order.save();
  }
  await order.populate([
    { path: 'user', select: 'name email' },
    { path: 'statusHistory.by', select: 'name' },
  ]);
  res.json({ order });
}

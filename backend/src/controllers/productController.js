import Product from '../models/Product.js';
import { HttpError } from '../middleware/error.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function pickProductFields(body = {}) {
  const fields = {};
  for (const key of ['name', 'description', 'price', 'category', 'image', 'stock']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

export async function listProducts(req, res) {
  const { search = '', category = '', sort = 'newest' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(String(search)), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }
  if (category) filter.category = String(category);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ products, page, pages: Math.max(1, Math.ceil(total / limit)), total });
}

export async function listCategories(_req, res) {
  const categories = await Product.distinct('category');
  res.json({ categories: categories.sort() });
}

export async function getProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ product });
}

export async function createProduct(req, res) {
  const product = await Product.create(pickProductFields(req.body));
  res.status(201).json({ product });
}

export async function updateProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, pickProductFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ product });
}

export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ message: 'Product deleted' });
}

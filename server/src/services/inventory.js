import mongoose from 'mongoose';
import { Category, Product, StockMovement } from '../models/index.js';
import { escapeRegex, HttpError } from '../utils/http.js';

async function transaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}
async function lockCategory(id, session) {
  const category = await Category.findByIdAndUpdate(
    id,
    { $inc: { __v: 1 } },
    { session, returnDocument: 'after' }
  );
  if (!category) throw new HttpError(400, 'Category does not exist');
}
async function record(product, type, previousQuantity, newQuantity, reason, user, session) {
  await StockMovement.create(
    [
      {
        product: product._id,
        productName: product.name,
        sku: product.sku,
        type,
        quantity: Math.abs(newQuantity - previousQuantity),
        previousQuantity,
        newQuantity,
        reason,
        performedBy: user
      }
    ],
    { session }
  );
}
export async function createProduct(data, user) {
  return transaction(async (session) => {
    await lockCategory(data.category, session);
    const [product] = await Product.create([{ ...data, createdBy: user }], { session });
    if (product.quantity > 0)
      await record(product, 'STOCK_IN', 0, product.quantity, 'Opening stock', user, session);
    return product;
  });
}
export async function updateProduct(id, data) {
  return transaction(async (session) => {
    await lockCategory(data.category, session);
    const product = await Product.findByIdAndUpdate(id, data, {
      session,
      returnDocument: 'after',
      runValidators: true
    });
    if (!product) throw new HttpError(404, 'Product not found');
    return product;
  });
}
export async function deleteProduct(id) {
  return transaction(async (session) => {
    const product = await Product.findById(id).session(session);
    if (!product) throw new HttpError(404, 'Product not found');
    if (product.quantity !== 0)
      throw new HttpError(409, 'Remove remaining stock before deleting this product');
    await Product.deleteOne({ _id: id }, { session });
  });
}
export async function deleteCategory(id) {
  return transaction(async (session) => {
    await lockCategory(id, session);
    if (await Product.exists({ category: id }).session(session))
      throw new HttpError(409, 'Reassign or remove products in this category first');
    await Category.deleteOne({ _id: id }, { session });
  });
}
export async function moveStock({ product: id, quantity, reason }, type, user) {
  return transaction(async (session) => {
    const product = await Product.findById(id).session(session);
    if (!product) throw new HttpError(404, 'Product not found');
    const previous = product.quantity;
    const next =
      type === 'STOCK_IN'
        ? previous + quantity
        : type === 'STOCK_OUT'
          ? previous - quantity
          : quantity;
    if (next < 0 || next > 1_000_000_000)
      throw new HttpError(400, 'Resulting stock is outside the allowed range');
    if (next === previous) throw new HttpError(400, 'Stock quantity must change');
    product.quantity = next;
    await product.save({ session });
    await record(product, type, previous, next, reason, user, session);
    return { product, previousQuantity: previous, newQuantity: next };
  });
}
function pagination(query) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1));
  const limit = Math.max(1, Math.min(100, Number.parseInt(query.limit, 10) || 15));
  return { page, limit, skip: (page - 1) * limit };
}
export async function listProducts(query) {
  const { page, limit, skip } = pagination(query);
  const filter = {};
  if (typeof query.search === 'string' && query.search) {
    const regex = new RegExp(escapeRegex(query.search.slice(0, 150)), 'i');
    filter.$or = [{ name: regex }, { sku: regex }];
  }
  if (query.category) {
    if (!mongoose.isValidObjectId(query.category)) throw new HttpError(400, 'Invalid category');
    filter.category = query.category;
  }
  if (query.status === 'out') filter.quantity = 0;
  if (query.status === 'low') filter.$expr = { $lte: ['$quantity', '$minimumStock'] };
  if (query.status === 'healthy') filter.$expr = { $gt: ['$quantity', '$minimumStock'] };
  const sort = {
    name: { name: 1 },
    '-name': { name: -1 },
    quantity: { quantity: 1 },
    '-quantity': { quantity: -1 }
  }[query.sort] || { createdAt: -1 };
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name').sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter)
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) };
}
export async function listMovements(query) {
  const { page, limit, skip } = pagination(query);
  const filter = {};
  if (query.type && ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'].includes(query.type))
    filter.type = query.type;
  if (typeof query.search === 'string' && query.search) {
    const regex = new RegExp(escapeRegex(query.search.slice(0, 150)), 'i');
    filter.$or = [{ productName: regex }, { sku: regex }, { reason: regex }];
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    for (const [key, op] of [
      ['from', '$gte'],
      ['to', '$lte']
    ]) {
      if (!query[key]) continue;
      const date = new Date(query[key]);
      if (Number.isNaN(date.getTime())) throw new HttpError(400, 'Invalid date');
      if (key === 'to' && /^\d{4}-\d{2}-\d{2}$/.test(query[key])) date.setUTCHours(23, 59, 59, 999);
      filter.createdAt[op] = date;
    }
  }
  const [items, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('performedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StockMovement.countDocuments(filter)
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) };
}

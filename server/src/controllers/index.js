import * as auth from '../services/auth.js';
import * as inventory from '../services/inventory.js';
import * as analytics from '../services/analytics.js';
import { Category, Product } from '../models/index.js';
import { HttpError, respond } from '../utils/http.js';

export const register = async (req, res) =>
  respond(res, await auth.register(req.body), 'Account created', 201);
export const login = async (req, res) => respond(res, await auth.login(req.body), 'Signed in');
export const me = (req, res) => respond(res, req.user);
export const products = async (req, res) => respond(res, await inventory.listProducts(req.query));
export async function product(req, res) {
  const item = await Product.findById(req.params.id).populate('category', 'name');
  if (!item) throw new HttpError(404, 'Product not found');
  return respond(res, item);
}
export const createProduct = async (req, res) =>
  respond(res, await inventory.createProduct(req.body, req.user._id), 'Product created', 201);
export const updateProduct = async (req, res) =>
  respond(res, await inventory.updateProduct(req.params.id, req.body), 'Product updated');
export async function deleteProduct(req, res) {
  await inventory.deleteProduct(req.params.id);
  return respond(res, null, 'Product deleted');
}
export async function categories(_req, res) {
  const items = await Category.aggregate([
    { $lookup: { from: 'products', localField: '_id', foreignField: 'category', as: 'products' } },
    { $project: { name: 1, description: 1, createdAt: 1, count: { $size: '$products' } } },
    { $sort: { name: 1 } }
  ]);
  return respond(res, items);
}
export const createCategory = async (req, res) =>
  respond(
    res,
    await Category.create({ ...req.body, createdBy: req.user._id }),
    'Category created',
    201
  );
export async function updateCategory(req, res) {
  const item = await Category.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after',
    runValidators: true
  });
  if (!item) throw new HttpError(404, 'Category not found');
  return respond(res, item, 'Category updated');
}
export async function deleteCategory(req, res) {
  await inventory.deleteCategory(req.params.id);
  return respond(res, null, 'Category deleted');
}
export const movement = (type) => async (req, res) =>
  respond(res, await inventory.moveStock(req.body, type, req.user._id), 'Stock updated', 201);
export const history = async (req, res) => respond(res, await inventory.listMovements(req.query));
export const stats = async (_req, res) => respond(res, await analytics.stats());
export const charts = async (_req, res) => respond(res, await analytics.charts());
export const recent = async (_req, res) => respond(res, await analytics.recent());
export const alerts = async (_req, res) => respond(res, await analytics.alerts());
export async function report(_req, res) {
  const [summary, chart] = await Promise.all([analytics.stats(), analytics.charts()]);
  return respond(res, { summary, ...chart });
}

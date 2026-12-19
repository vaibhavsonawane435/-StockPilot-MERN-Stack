import { Category, Product, StockMovement } from '../models/index.js';

export async function stats() {
  const [result] = await Product.aggregate([
    {
      $group: {
        _id: null,
        products: { $sum: 1 },
        units: { $sum: '$quantity' },
        value: { $sum: { $multiply: ['$quantity', '$costPrice'] } },
        low: { $sum: { $cond: [{ $lte: ['$quantity', '$minimumStock'] }, 1, 0] } },
        out: { $sum: { $cond: [{ $eq: ['$quantity', 0] }, 1, 0] } }
      }
    }
  ]);
  return result || { products: 0, units: 0, value: 0, low: 0, out: 0 };
}
export async function charts() {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 29);
  start.setUTCHours(0, 0, 0, 0);
  const [categories, movement] = await Promise.all([
    Category.aggregate([
      {
        $lookup: { from: 'products', localField: '_id', foreignField: 'category', as: 'products' }
      },
      {
        $project: { name: 1, count: { $size: '$products' }, units: { $sum: '$products.quantity' } }
      }
    ]),
    StockMovement.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            type: '$type'
          },
          quantity: { $sum: '$quantity' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.day': 1 } }
    ])
  ]);
  return { categories, movement };
}
export async function alerts() {
  return Product.find({ $expr: { $lte: ['$quantity', '$minimumStock'] } })
    .populate('category', 'name')
    .sort({ quantity: 1 })
    .limit(100);
}
export async function recent() {
  const [products, movements] = await Promise.all([
    Product.find().sort({ createdAt: -1 }).limit(5).populate('category', 'name'),
    StockMovement.find().sort({ createdAt: -1 }).limit(5).populate('performedBy', 'name')
  ]);
  return { products, movements };
}

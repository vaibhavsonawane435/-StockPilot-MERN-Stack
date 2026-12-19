import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const { Schema, model } = mongoose;
const reference = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const nonnegative = { type: Number, required: true, min: 0 };

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'inventory_manager'], default: 'inventory_manager' }
  },
  { timestamps: true }
);
userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  }
});

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    createdBy: reference('User')
  },
  { timestamps: true }
);
categorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: '' },
    category: { ...reference('Category'), index: true },
    costPrice: nonnegative,
    sellingPrice: nonnegative,
    quantity: { ...nonnegative, default: 0 },
    minimumStock: { ...nonnegative, default: 0 },
    supplier: { type: String, default: '' },
    createdBy: reference('User')
  },
  { timestamps: true }
);

const movementSchema = new Schema(
  {
    product: reference('Product'),
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    type: { type: String, enum: ['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT'], required: true },
    quantity: nonnegative,
    previousQuantity: nonnegative,
    newQuantity: nonnegative,
    reason: { type: String, required: true },
    performedBy: reference('User')
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
movementSchema.index({ createdAt: -1 });

export const User = model('User', userSchema);
export const Category = model('Category', categorySchema);
export const Product = model('Product', productSchema);
export const StockMovement = model('StockMovement', movementSchema);

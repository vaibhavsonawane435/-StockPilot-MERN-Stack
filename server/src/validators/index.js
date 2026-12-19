import { z } from 'zod';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');
const text = z.string().trim().max(500);
const integer = z.number().int().nonnegative().max(1_000_000_000);
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z
    .string()
    .min(8)
    .max(72)
    .refine((v) => Buffer.byteLength(v) <= 72, 'Password exceeds 72 bytes'),
  registrationCode: z.string().max(200).optional()
});
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(72)
});
export const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: text.optional()
});
export const productSchema = z.object({
  name: z.string().trim().min(1).max(150),
  sku: z.string().trim().min(1).max(80),
  description: text.optional(),
  category: id,
  costPrice: z.number().finite().nonnegative(),
  sellingPrice: z.number().finite().nonnegative(),
  quantity: integer.default(0),
  minimumStock: integer,
  supplier: text.optional()
});
export const productUpdateSchema = productSchema.omit({ quantity: true });
export const movementSchema = z.object({
  product: id,
  quantity: integer,
  reason: z.string().trim().min(1).max(500)
});

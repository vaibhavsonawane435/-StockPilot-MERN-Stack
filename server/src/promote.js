import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from './models/index.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.MONGODB_URI)
  throw new Error('Provide an email argument and MONGODB_URI');
await mongoose.connect(process.env.MONGODB_URI);
try {
  const user = await User.findOneAndUpdate(
    { email },
    { role: 'admin' },
    { returnDocument: 'after' }
  );
  if (!user) throw new Error('Account not found');
  console.log('Account promoted to admin');
} finally {
  await mongoose.disconnect();
}

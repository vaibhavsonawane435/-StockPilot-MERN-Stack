import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { app } from './app.js';

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('Set MONGODB_URI and a JWT_SECRET of at least 32 characters');
}
if (process.env.NODE_ENV === 'production' && !process.env.REGISTRATION_CODE) {
  throw new Error('Set REGISTRATION_CODE to restrict access to the shared workspace');
}
await connectDatabase(process.env.MONGODB_URI);
await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
const server = app.listen(process.env.PORT || 5000, () =>
  console.log('StockPilot API is listening')
);
async function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

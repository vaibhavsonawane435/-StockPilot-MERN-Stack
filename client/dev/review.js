// Isolated, temporary workspace for local UI review. Never connects to a configured database.
import mongoose from 'mongoose';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { createTestReplica } from '../../server/dev/testReplica.js';

process.env.JWT_SECRET = 'local-review-only-secret-with-32-characters';
process.env.CLIENT_URL = 'http://127.0.0.1:5173';
process.env.VITE_API_URL = 'http://127.0.0.1:5000/api';
delete process.env.REGISTRATION_CODE;
const { app } = await import('../../server/src/app.js');
const replica = await createTestReplica();
await mongoose.connect(replica.getUri());
await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
const server = app.listen(5000, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
async function call(path, body, token) {
  const response = await fetch('http://127.0.0.1:5000/api' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return result.data;
}
const { token } = await call('/auth/register', {
  name: 'Demo Manager',
  email: 'demo@example.com',
  password: 'LocalReview123!'
});
const catalog = [
  [
    'Lighting',
    [
      ['Desk lamp', 24, 5],
      ['Pendant light', 8, 3],
      ['LED strip', 0, 4]
    ]
  ],
  [
    'Furniture',
    [
      ['Oak stool', 16, 4],
      ['Side table', 7, 2]
    ]
  ],
  [
    'Accessories',
    [
      ['Cable organizer', 32, 8],
      ['Wall hook', 4, 5]
    ]
  ],
  ['Storage', [['Canvas basket', 13, 3]]]
];
let counter = 0;
for (const [name, items] of catalog) {
  const category = await call('/categories', { name }, token);
  for (const [productName, quantity, minimumStock] of items) {
    const i = ++counter;
    await call(
      '/products',
      {
        name: productName,
        sku: 'DEMO-' + String(i).padStart(3, '0'),
        category: category._id,
        costPrice: i * 4.5,
        sellingPrice: i * 7,
        quantity,
        minimumStock
      },
      token
    );
  }
}
const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { host: '127.0.0.1', port: 5173, strictPort: true }
});
await vite.listen();
console.log('Local review: http://127.0.0.1:5173');
console.log('Temporary account: demo@example.com / LocalReview123!');
async function close() {
  await vite.close();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await replica.stop();
  process.exit(0);
}
process.on('SIGINT', close);
process.on('SIGTERM', close);

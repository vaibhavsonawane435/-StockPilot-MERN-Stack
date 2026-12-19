import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { createTestReplica } from './testReplica.js';

const replica = await createTestReplica();
const socket = createServer();
await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const child = spawn(process.execPath, ['src/index.js'], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  env: {
    ...process.env,
    NODE_ENV: 'test',
    PORT: String(port),
    MONGODB_URI: replica.getUri(),
    JWT_SECRET: 'isolated-smoke-test-secret-with-32-characters',
    REGISTRATION_CODE: 'smoke-only-code'
  },
  stdio: ['ignore', 'pipe', 'pipe']
});
let output = '';
child.stdout.on('data', (chunk) => {
  output += chunk;
});
child.stderr.on('data', (chunk) => {
  output += chunk;
});
const base = 'http://127.0.0.1:' + port;
async function call(path, method = 'GET', body, token) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  return { status: response.status, body: await response.json() };
}
try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error(output || 'API exited during startup');
    try {
      ready = (await fetch(base + '/health')).ok;
    } catch {
      /* Wait for startup. */
    }
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, 'API did not start: ' + output);
  assert.equal((await call('/api/products')).status, 401);
  const registered = await call('/api/auth/register', 'POST', {
    name: 'Smoke Manager',
    email: 'smoke@example.com',
    password: 'SmokePassword123',
    registrationCode: 'smoke-only-code'
  });
  assert.equal(registered.status, 201);
  const token = registered.body.data.token;
  const category = await call('/api/categories', 'POST', { name: 'Lighting' }, token);
  assert.equal(category.status, 201);
  const product = await call(
    '/api/products',
    'POST',
    {
      name: 'Lamp',
      sku: 'SMOKE-1',
      category: category.body.data._id,
      costPrice: 5,
      sellingPrice: 10,
      quantity: 4,
      minimumStock: 2
    },
    token
  );
  assert.equal(product.status, 201);
  const movement = await call(
    '/api/stock/out',
    'POST',
    {
      product: product.body.data._id,
      quantity: 2,
      reason: 'Sale'
    },
    token
  );
  assert.equal(movement.status, 201);
  assert.equal(movement.body.data.newQuantity, 2);
  const stats = await call('/api/dashboard/stats', 'GET', undefined, token);
  assert.equal(stats.body.data.value, 10);
  const history = await call('/api/stock/movements', 'GET', undefined, token);
  assert.equal(history.body.data.total, 2);
  console.log(
    'HTTP smoke check passed: startup, authentication, catalog, stock, history, and valuation.'
  );
} finally {
  child.kill();
  await replica.stop();
}

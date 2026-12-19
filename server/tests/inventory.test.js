import mongoose from 'mongoose';
import { createTestReplica } from '../dev/testReplica.js';
import request from 'supertest';
import { app } from '../src/app.js';
import { User, Product, StockMovement } from '../src/models/index.js';

process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters';
let replica, token, category, product;
const auth = () => ({ Authorization: `Bearer ${token}` });
const payload = () => ({
  name: 'Desk lamp',
  sku: 'LAMP-01',
  category,
  description: 'LED lamp',
  costPrice: 12,
  sellingPrice: 24,
  quantity: 10,
  minimumStock: 3,
  supplier: 'North Supply'
});
beforeAll(async () => {
  replica = await createTestReplica();
  await mongoose.connect(replica.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  const registration = await request(app).post('/api/auth/register').send({
    name: 'Test Manager',
    email: 'manager@example.com',
    password: 'StrongPass123'
  });
  token = registration.body.data.token;
  const response = await request(app)
    .post('/api/categories')
    .set(auth())
    .send({ name: 'Lighting' });
  category = response.body.data._id;
});
afterAll(async () => {
  await mongoose.disconnect();
  if (replica) await replica.stop();
});
test('registration hashes passwords and excludes them from responses', async () => {
  const user = await User.findOne({ email: 'manager@example.com' }).select('+password');
  expect(user.password).not.toBe('StrongPass123');
  const me = await request(app).get('/api/auth/me').set(auth());
  expect(me.status).toBe(200);
  expect(me.body.data.password).toBeUndefined();
  expect(
    (
      await request(app).post('/api/auth/register').send({
        name: 'Duplicate',
        email: 'manager@example.com',
        password: 'StrongPass123'
      })
    ).status
  ).toBe(409);
});
test('login and access protection', async () => {
  expect((await request(app).get('/api/products')).status).toBe(401);
  expect(
    (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'manager@example.com', password: 'wrong' })
    ).status
  ).toBe(401);
  expect(
    (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'manager@example.com', password: 'StrongPass123' })
    ).status
  ).toBe(200);
  expect(
    (
      await request(app)
        .delete('/api/categories/' + category)
        .set(auth())
    ).status
  ).toBe(403);
});
test('product validation, creation and unique SKU', async () => {
  expect(
    (
      await request(app)
        .post('/api/products')
        .set(auth())
        .send({ ...payload(), quantity: -1 })
    ).status
  ).toBe(400);
  const created = await request(app).post('/api/products').set(auth()).send(payload());
  expect(created.status).toBe(201);
  product = created.body.data._id;
  expect((await request(app).post('/api/products').set(auth()).send(payload())).status).toBe(409);
  expect(await StockMovement.countDocuments({ product })).toBe(1);
});
test('product updates cannot bypass movement history', async () => {
  const response = await request(app)
    .put('/api/products/' + product)
    .set(auth())
    .send({ ...payload(), name: 'LED desk lamp', quantity: 999 });
  expect(response.status).toBe(200);
  expect(response.body.data.quantity).toBe(10);
  expect(response.body.data.name).toBe('LED desk lamp');
});
test('stock in, out, adjustment and rejection remain consistent', async () => {
  const move = (type, quantity) =>
    request(app)
      .post('/api/stock/' + type)
      .set(auth())
      .send({ product, quantity, reason: 'Test movement' });
  expect((await move('in', 5)).body.data.newQuantity).toBe(15);
  expect((await move('out', 4)).body.data.newQuantity).toBe(11);
  expect((await move('out', 100)).status).toBe(400);
  expect((await move('adjust', 2)).body.data.newQuantity).toBe(2);
  expect((await Product.findById(product)).quantity).toBe(2);
  expect(await StockMovement.countDocuments({ product })).toBe(4);
  const history = await request(app).get('/api/stock/movements?type=STOCK_OUT').set(auth());
  expect(history.body.data.items[0].previousQuantity).toBe(15);
});
test('dashboard reflects actual quantities and category deletion is protected', async () => {
  const response = await request(app).get('/api/dashboard/stats').set(auth());
  expect(response.body.data).toMatchObject({ products: 1, units: 2, value: 24, low: 1, out: 0 });
  expect((await request(app).get('/api/dashboard/alerts').set(auth())).body.data).toHaveLength(1);
  expect(
    (await request(app).get('/api/reports/inventory').set(auth())).body.data.categories[0].count
  ).toBe(1);
  await User.updateOne({ email: 'manager@example.com' }, { role: 'admin' });
  expect(
    (
      await request(app)
        .delete('/api/categories/' + category)
        .set(auth())
    ).status
  ).toBe(409);
});
test('delete requires zero stock and retains history', async () => {
  expect(
    (
      await request(app)
        .delete('/api/products/' + product)
        .set(auth())
    ).status
  ).toBe(409);
  expect(
    (
      await request(app)
        .post('/api/stock/adjust')
        .set(auth())
        .send({ product, quantity: 0, reason: 'Closing stock' })
    ).status
  ).toBe(201);
  expect(
    (
      await request(app)
        .delete('/api/products/' + product)
        .set(auth())
    ).status
  ).toBe(200);
  expect(await StockMovement.countDocuments({ product })).toBe(5);
  expect(
    (
      await request(app)
        .delete('/api/categories/' + category)
        .set(auth())
    ).status
  ).toBe(200);
});
test('workspace registration code restricts new accounts', async () => {
  process.env.REGISTRATION_CODE = 'private-test-code';
  try {
    const body = { name: 'New Manager', email: 'new@example.com', password: 'StrongPass123' };
    expect((await request(app).post('/api/auth/register').send(body)).status).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/auth/register')
          .send({ ...body, registrationCode: 'private-test-code' })
      ).status
    ).toBe(201);
  } finally {
    delete process.env.REGISTRATION_CODE;
  }
});
test('concurrent removals cannot oversell stock', async () => {
  const cat = await request(app).post('/api/categories').set(auth()).send({ name: 'Hardware' });
  const created = await request(app)
    .post('/api/products')
    .set(auth())
    .send({
      ...payload(),
      category: cat.body.data._id,
      sku: 'RACE-01',
      quantity: 10
    });
  const id = created.body.data._id;
  const results = await Promise.all(
    [1, 2].map(() =>
      request(app)
        .post('/api/stock/out')
        .set(auth())
        .send({ product: id, quantity: 7, reason: 'Sale' })
    )
  );
  expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
  expect((await Product.findById(id)).quantity).toBe(3);
  expect(await StockMovement.countDocuments({ product: id })).toBe(2);
});

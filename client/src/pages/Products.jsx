import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { errorMessage, get, post, put, remove } from '../services/api';
import {
  date,
  Empty,
  ErrorState,
  Field,
  Loading,
  Modal,
  money,
  PageTitle,
  StockBadge,
  useResource
} from '../components/common';
import Confirm from '../components/Confirm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const whole = z.number().int('Use a whole number').nonnegative('Must be zero or greater');
const schema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(150),
  sku: z.string().trim().min(1, 'SKU is required').max(80),
  description: z.string().max(500),
  category: z.string().min(1, 'Select a category'),
  costPrice: z.number().nonnegative('Must be zero or greater'),
  sellingPrice: z.number().nonnegative('Must be zero or greater'),
  quantity: whole,
  minimumStock: whole,
  supplier: z.string().max(500)
});
export function ProductForm({ product, categories, close, saved }) {
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name || '',
      sku: product?.sku || '',
      description: product?.description || '',
      category: product?.category?._id || '',
      costPrice: product?.costPrice ?? 0,
      sellingPrice: product?.sellingPrice ?? 0,
      quantity: product?.quantity ?? 0,
      minimumStock: product?.minimumStock ?? 0,
      supplier: product?.supplier || ''
    }
  });
  async function submit(values) {
    try {
      if (product) {
        const { quantity: _quantity, ...updates } = values;
        await put(`/products/${product._id}`, updates);
      } else await post('/products', values);
      saved();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  const input = (name, label, type = 'text') => (
    <Field label={label} error={errors[name]?.message}>
      <input
        type={type}
        step={type === 'number' ? 'any' : undefined}
        {...register(name, type === 'number' ? { valueAsNumber: true } : {})}
      />
    </Field>
  );
  return (
    <Modal title={product ? 'Edit product' : 'Add product'} close={close}>
      <form onSubmit={handleSubmit(submit)} className="form-stack">
        <div className="form-grid">
          {input('name', 'Product name')}
          {input('sku', 'SKU')}
        </div>
        <Field label="Category" error={errors.category?.message}>
          <select {...register('category')}>
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        {!categories.length && (
          <p className="muted">
            Create a category before adding a product.{' '}
            <Link to="/categories" onClick={close}>
              Go to categories
            </Link>
          </p>
        )}
        <Field label="Description" error={errors.description?.message}>
          <textarea {...register('description')} rows={2} />
        </Field>
        <div className="form-grid">
          {input('costPrice', 'Cost price (USD)', 'number')}
          {input('sellingPrice', 'Selling price (USD)', 'number')}
        </div>
        <div className="form-grid">
          {!product && input('quantity', 'Opening quantity', 'number')}
          {input('minimumStock', 'Minimum stock', 'number')}
        </div>
        {input('supplier', 'Supplier')}
        {error && (
          <div role="alert" className="inline-error">
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={close}>
            Cancel
          </button>
          <button className="button primary" disabled={isSubmitting || !categories.length}>
            {isSubmitting ? 'Saving…' : 'Save product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function ProductDetails({ product, close }) {
  const details = [
    ['SKU', product.sku],
    ['Category', product.category?.name],
    ['Cost price', money(product.costPrice)],
    ['Selling price', money(product.sellingPrice)],
    ['Stock quantity', product.quantity],
    ['Minimum stock', product.minimumStock],
    ['Supplier', product.supplier || '—'],
    ['Created', date(product.createdAt)],
    ['Updated', date(product.updatedAt)]
  ];
  return (
    <Modal title={product.name} close={close}>
      <StockBadge product={product} />
      <p>{product.description || 'No description provided.'}</p>
      <dl className="details">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || value === 0 ? value : '—'}</dd>
          </div>
        ))}
      </dl>
      <div className="modal-actions">
        <Link className="button primary" to={`/stock?product=${product._id}`} onClick={close}>
          Manage stock
        </Link>
      </div>
    </Modal>
  );
}
export default function Products() {
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState(null);
  const [search, setSearch] = useState(params.get('search') || '');
  const { user } = useAuth();
  const notify = useToast();
  const query = params.toString();
  const products = useResource(() => get('/products', Object.fromEntries(params)), [query]);
  const categories = useResource(() => get('/categories'), []);
  useEffect(() => {
    setSearch(params.get('search') || '');
  }, [query]);
  useEffect(() => {
    if (params.get('new') === '1') {
      setDialog({ type: 'form' });
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
  }, [query]);
  function filter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  }
  function saved() {
    setDialog(null);
    products.refresh();
    notify('Product saved');
  }
  async function deleted() {
    await remove(`/products/${dialog.product._id}`);
    products.refresh();
    notify('Product deleted');
  }
  return (
    <>
      <PageTitle
        eyebrow="Catalog"
        title="Products"
        description="Manage your product catalog and stock thresholds."
        actions={
          <button className="button primary" onClick={() => setDialog({ type: 'form' })}>
            <Plus size={18} /> Add product
          </button>
        }
      />
      <section className="panel">
        <div className="filter-bar">
          <form
            className="search-box"
            onSubmit={(e) => {
              e.preventDefault();
              filter('search', search.trim());
            }}
          >
            <Search size={17} />
            <input
              placeholder="Search name or SKU"
              aria-label="Search name or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="text-link">Search</button>
          </form>
          <select
            aria-label="Filter category"
            value={params.get('category') || ''}
            onChange={(e) => filter('category', e.target.value)}
          >
            <option value="">All categories</option>
            {categories.data?.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter stock status"
            value={params.get('status') || ''}
            onChange={(e) => filter('status', e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="healthy">Healthy stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
          <select
            aria-label="Sort products"
            value={params.get('sort') || ''}
            onChange={(e) => filter('sort', e.target.value)}
          >
            <option value="">Newest first</option>
            <option value="name">Name A–Z</option>
            <option value="-name">Name Z–A</option>
            <option value="quantity">Quantity ascending</option>
            <option value="-quantity">Quantity descending</option>
          </select>
        </div>
        {categories.error && <ErrorState message={categories.error} retry={categories.refresh} />}
        {products.loading ? (
          <Loading />
        ) : products.error ? (
          <ErrorState message={products.error} retry={products.refresh} />
        ) : !products.data.items.length ? (
          <Empty title="No products found">Add a product or change your filters.</Empty>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Cost price</th>
                    <th>Quantity</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.data.items.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <strong>{p.name}</strong>
                        <small>{p.sku}</small>
                      </td>
                      <td>{p.category?.name || '—'}</td>
                      <td>{money(p.costPrice)}</td>
                      <td>{p.quantity}</td>
                      <td>
                        <StockBadge product={p} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            aria-label={`View ${p.name}`}
                            onClick={() => setDialog({ type: 'view', product: p })}
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            aria-label={`Edit ${p.name}`}
                            onClick={() => setDialog({ type: 'form', product: p })}
                          >
                            <Pencil size={17} />
                          </button>
                          {user.role === 'admin' && (
                            <button
                              aria-label={`Delete ${p.name}`}
                              onClick={() => setDialog({ type: 'delete', product: p })}
                            >
                              <Trash2 size={17} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                {products.data.total} products · Page {products.data.page} of {products.data.pages}
              </span>
              <div>
                <button
                  className="button secondary"
                  disabled={products.data.page <= 1}
                  onClick={() => filter('page', products.data.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="button secondary"
                  disabled={products.data.page >= products.data.pages}
                  onClick={() => filter('page', products.data.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
      {dialog?.type === 'form' && (
        <ProductForm
          key={dialog.product?._id || 'new'}
          product={dialog.product}
          categories={categories.data || []}
          close={() => setDialog(null)}
          saved={saved}
        />
      )}
      {dialog?.type === 'view' && (
        <ProductDetails product={dialog.product} close={() => setDialog(null)} />
      )}
      {dialog?.type === 'delete' && (
        <Confirm title="Delete product?" close={() => setDialog(null)} onConfirm={deleted}>
          Delete {dialog.product.name}? Remaining stock must be removed first. Movement history is
          retained.
        </Confirm>
      )}
    </>
  );
}

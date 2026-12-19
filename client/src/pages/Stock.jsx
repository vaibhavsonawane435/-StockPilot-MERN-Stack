import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { errorMessage, get, post } from '../services/api';
import {
  Empty,
  ErrorState,
  Field,
  Loading,
  PageTitle,
  StockBadge,
  useResource
} from '../components/common';
import { useToast } from '../context/ToastContext';

const schema = z.object({
  product: z.string().min(1, 'Select a product'),
  type: z.enum(['in', 'out', 'adjust']),
  quantity: z.number().int('Enter a whole number').nonnegative('Cannot be negative'),
  reason: z.string().trim().min(1, 'A reason is required').max(500)
});
export default function Stock() {
  const [params] = useSearchParams();
  const initial = params.get('product') || '';
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [error, setError] = useState('');
  const notify = useToast();
  const products = useResource(async () => {
    const list = await get('/products', { search: term, limit: 100 });
    const selected = initial ? await get(`/products/${initial}`) : null;
    return selected && !list.items.some((p) => p._id === selected._id)
      ? [selected, ...list.items]
      : list.items;
  }, [term, initial]);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { product: initial, type: 'in', quantity: 1, reason: '' }
  });
  const selected = products.data?.find((p) => p._id === watch('product'));
  const type = watch('type');
  async function submit({ product, quantity, reason, type: movementType }) {
    setError('');
    try {
      await post(`/stock/${movementType}`, { product, quantity, reason });
      notify('Stock movement recorded');
      reset({ product, type: movementType, quantity: 1, reason: '' });
      products.refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="Operations"
        title="Stock control"
        description="Record receipts, removals, and inventory adjustments."
        actions={
          <Link className="button secondary" to="/history">
            View history
          </Link>
        }
      />
      <section className="panel narrow-panel">
        <div className="panel-heading">
          <div>
            <h2>Record a movement</h2>
            <p>Every change is saved to the inventory history.</p>
          </div>
        </div>
        <form className="form-stack" onSubmit={handleSubmit(submit)}>
          <div className="search-box">
            <input
              aria-label="Find product"
              placeholder="Find product by name or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="button" className="text-link" onClick={() => setTerm(search)}>
              Find
            </button>
          </div>
          {products.loading && <Loading />}
          {products.error && <ErrorState message={products.error} retry={products.refresh} />}
          <Field label="Product" error={errors.product?.message}>
            <select {...register('product')} value={watch('product')}>
              <option value="">Select product</option>
              {products.data?.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} · {p.sku}
                </option>
              ))}
            </select>
          </Field>
          {selected && (
            <div className="stock-preview">
              <span>Current stock · {selected.quantity} units</span>
              <StockBadge product={selected} />
            </div>
          )}
          <Field label="Movement type" error={errors.type?.message}>
            <select {...register('type')}>
              <option value="in">Stock in</option>
              <option value="out">Stock out</option>
              <option value="adjust">Adjustment</option>
            </select>
          </Field>
          <Field
            label={type === 'adjust' ? 'New stock quantity' : 'Quantity'}
            error={errors.quantity?.message}
          >
            <input
              type="number"
              step="1"
              min="0"
              {...register('quantity', { valueAsNumber: true })}
            />
          </Field>
          <Field label="Reason" error={errors.reason?.message}>
            <textarea placeholder="e.g. Supplier delivery" rows={3} {...register('reason')} />
          </Field>
          {error && (
            <div className="inline-error" role="alert">
              {error}
            </div>
          )}
          <div>
            <button className="button primary" disabled={isSubmitting || products.loading}>
              {isSubmitting ? 'Recording…' : 'Record movement'}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}

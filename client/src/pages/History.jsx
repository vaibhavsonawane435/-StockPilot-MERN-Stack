import { useSearchParams } from 'react-router-dom';
import { get } from '../services/api';
import {
  date,
  Empty,
  ErrorState,
  Loading,
  MovementBadge,
  PageTitle,
  useResource
} from '../components/common';

export default function History() {
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const data = useResource(() => get('/stock/movements', Object.fromEntries(params)), [query]);
  function filter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: key !== 'page' });
  }
  return (
    <>
      <PageTitle
        eyebrow="Operations"
        title="Movement history"
        description="Audit stock changes across your inventory."
      />
      <section className="panel">
        <div className="filter-bar">
          <input
            aria-label="Search history"
            placeholder="Search product, SKU, reason"
            value={params.get('search') || ''}
            onChange={(e) => filter('search', e.target.value)}
          />
          <select
            aria-label="Movement type"
            value={params.get('type') || ''}
            onChange={(e) => filter('type', e.target.value)}
          >
            <option value="">All types</option>
            <option value="STOCK_IN">Stock in</option>
            <option value="STOCK_OUT">Stock out</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>
          <label className="date-filter">
            From{' '}
            <input
              type="date"
              value={params.get('from') || ''}
              onChange={(e) => filter('from', e.target.value)}
            />
          </label>
          <label className="date-filter">
            To{' '}
            <input
              type="date"
              value={params.get('to') || ''}
              onChange={(e) => filter('to', e.target.value)}
            />
          </label>
        </div>
        {data.loading ? (
          <Loading />
        ) : data.error ? (
          <ErrorState message={data.error} retry={data.refresh} />
        ) : data.data.items.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Type</th>
                    <th>Changed</th>
                    <th>Previous</th>
                    <th>New</th>
                    <th>Reason</th>
                    <th>User</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.items.map((m) => (
                    <tr key={m._id}>
                      <td>
                        <strong>{m.productName}</strong>
                        <small>{m.sku}</small>
                      </td>
                      <td>
                        <MovementBadge type={m.type} />
                      </td>
                      <td>{m.quantity}</td>
                      <td>{m.previousQuantity}</td>
                      <td>{m.newQuantity}</td>
                      <td>{m.reason}</td>
                      <td>{m.performedBy?.name || 'Former user'}</td>
                      <td>{date(m.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                {data.data.total} movements · Page {data.data.page} of {data.data.pages}
              </span>
              <div>
                <button
                  className="button secondary"
                  disabled={data.data.page <= 1}
                  onClick={() => filter('page', data.data.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="button secondary"
                  disabled={data.data.page >= data.data.pages}
                  onClick={() => filter('page', data.data.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <Empty title="No movements found">
            Stock changes matching your filters will appear here.
          </Empty>
        )}
      </section>
    </>
  );
}

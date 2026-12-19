import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Inbox, LoaderCircle, X } from 'lucide-react';
import { errorMessage } from '../services/api';

export function useResource(loader, dependencies) {
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setState((old) => ({ ...old, loading: true, error: '' }));
    Promise.resolve()
      .then(loader)
      .then(
        (data) => {
          if (active) setState({ loading: false, data, error: '' });
        },
        (error) => {
          if (active) setState({ loading: false, data: null, error: errorMessage(error) });
        }
      );
    return () => {
      active = false;
    };
    // The caller supplies the dependencies used by its loader.
  }, [...dependencies, version]);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, refresh };
}
export function Loading() {
  return (
    <div className="state">
      <LoaderCircle className="spin" size={22} /> Loading workspace…
    </div>
  );
}
export function ErrorState({ message, retry }) {
  return (
    <div className="state error-state">
      <AlertCircle size={22} />
      <span>{message}</span>
      {retry && (
        <button className="button secondary" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function Empty({ title = 'Nothing here yet', children }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Inbox size={22} />
      </div>
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}
export function Modal({ title, children, close }) {
  useEffect(() => {
    const key = (event) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close]);
  return (
    <div className="overlay" onMouseDown={close}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Field({ label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && (
        <small role="alert" className="field-error">
          {error}
        </small>
      )}
    </label>
  );
}
export function PageTitle({ eyebrow, title, description, actions }) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
export const number = (n) => new Intl.NumberFormat('en-US').format(n ?? 0);
export const money = (n) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  }).format(n ?? 0);
export const date = (v) =>
  v
    ? new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
export const status = (p) =>
  p.quantity === 0 ? 'out' : p.quantity <= p.minimumStock ? 'low' : 'healthy';
export function StockBadge({ product }) {
  const state = status(product);
  return (
    <span className={`badge ${state}`}>
      <i />
      {{ out: 'Out of stock', low: 'Low stock', healthy: 'In stock' }[state]}
    </span>
  );
}
export function MovementBadge({ type }) {
  return (
    <span className={`badge movement-${type}`}>
      {{ STOCK_IN: 'Stock in', STOCK_OUT: 'Stock out', ADJUSTMENT: 'Adjustment' }[type]}
    </span>
  );
}

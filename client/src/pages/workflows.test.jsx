import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Auth from './Auth';
import { ProductForm } from './Products';
import Dashboard from './Dashboard';
import Stock from './Stock';
import { ToastProvider } from '../context/ToastContext';
import { get } from '../services/api';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false, authenticate: vi.fn() })
}));
vi.mock('../services/api', () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  remove: vi.fn(),
  errorMessage: () => 'API unavailable'
}));
vi.mock('../components/Charts', () => ({ InventoryCharts: () => <div>Charts</div> }));
const wrap = (component) => render(<MemoryRouter>{component}</MemoryRouter>);

describe('workspace forms and states', () => {
  beforeEach(() => vi.clearAllMocks());
  it('validates login before submitting', async () => {
    const user = userEvent.setup();
    wrap(<Auth mode="login" />);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
  });
  it('requires product name, SKU and category', async () => {
    const user = userEvent.setup();
    wrap(
      <ProductForm
        categories={[{ _id: 'abc', name: 'Lighting' }]}
        close={() => {}}
        saved={() => {}}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Save product' }));
    expect(await screen.findByText('Product name is required')).toBeInTheDocument();
    expect(screen.getByText('SKU is required')).toBeInTheDocument();
    expect(screen.getByText('Select a category', { selector: 'small' })).toBeInTheDocument();
  });
  it('renders dashboard error and retry states', async () => {
    get.mockRejectedValue(new Error('offline'));
    wrap(<Dashboard />);
    expect(await screen.findByText('API unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
  it('renders real dashboard values and empty states', async () => {
    get.mockImplementation(async (path) => {
      if (path.endsWith('/stats')) return { products: 2, units: 14, value: 42, low: 1, out: 0 };
      if (path.endsWith('/charts')) return { categories: [], movement: [] };
      if (path.endsWith('/recent-activity')) return { products: [], movements: [] };
      return [];
    });
    wrap(<Dashboard />);
    await waitFor(() => expect(screen.getByText('$42.00')).toBeInTheDocument());
    expect(screen.getByText('No products yet')).toBeInTheDocument();
  });
  it('shows the selected product when stock control loads', async () => {
    const product = { _id: 'abc', name: 'Lamp', sku: 'L-1', quantity: 4, minimumStock: 1 };
    get.mockImplementation(async (path) => (path === '/products' ? { items: [product] } : product));
    render(
      <MemoryRouter initialEntries={['/stock?product=abc']}>
        <ToastProvider>
          <Stock />
        </ToastProvider>
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByLabelText('Product')).toHaveValue('abc'));
    expect(screen.getByText('Current stock · 4 units')).toBeInTheDocument();
  });
});

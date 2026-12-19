import {
  ArrowDownUp,
  ArrowRight,
  CircleDollarSign,
  Package,
  PackageOpen,
  TriangleAlert,
  Boxes,
  Plus
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { get } from '../services/api';
import {
  date,
  Empty,
  ErrorState,
  Loading,
  money,
  MovementBadge,
  number,
  PageTitle,
  StockBadge,
  useResource
} from '../components/common';
import { InventoryCharts } from '../components/Charts';

function StatCards({ stats }) {
  const cards = [
    ['Total products', number(stats.products), Package, 'indigo'],
    ['Inventory units', number(stats.units), Boxes, 'blue'],
    ['Inventory value', money(stats.value), CircleDollarSign, 'teal'],
    ['Low stock', number(stats.low), TriangleAlert, 'amber'],
    ['Out of stock', number(stats.out), PackageOpen, 'rose']
  ];
  return (
    <div className="stats-grid">
      {cards.map(([label, value, Icon, tone]) => (
        <div className="stat-card" key={label}>
          <span className={`stat-icon ${tone}`}>
            <Icon size={20} />
          </span>
          <span className="stat-label">{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
export default function Dashboard() {
  const data = useResource(async () => {
    const [stats, charts, recent, alerts] = await Promise.all([
      get('/dashboard/stats'),
      get('/dashboard/charts'),
      get('/dashboard/recent-activity'),
      get('/dashboard/alerts')
    ]);
    return { stats, charts, recent, alerts };
  }, []);
  return (
    <>
      <PageTitle
        eyebrow="Workspace overview"
        title="Inventory overview"
        description="A live view of your stock, value, and recent activity."
        actions={
          <Link className="button primary" to="/products?new=1">
            <Plus size={17} /> Add product
          </Link>
        }
      />
      {data.loading ? (
        <Loading />
      ) : data.error ? (
        <ErrorState message={data.error} retry={data.refresh} />
      ) : (
        <>
          <StatCards stats={data.data.stats} />
          <InventoryCharts {...data.data.charts} />
          <div className="detail-grid">
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Recently added</h2>
                  <p>Latest products in your workspace</p>
                </div>
                <Link className="text-link" to="/products">
                  View all <ArrowRight size={15} />
                </Link>
              </div>
              {data.data.recent.products.length ? (
                <div className="list-rows">
                  {data.data.recent.products.map((p) => (
                    <Link
                      key={p._id}
                      className="list-row"
                      to={`/products?search=${encodeURIComponent(p.sku)}`}
                    >
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {p.sku} · {p.category?.name}
                        </small>
                      </span>
                      <StockBadge product={p} />
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty title="No products yet">Add your first product to get started.</Empty>
              )}
            </section>
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Stock alerts</h2>
                  <p>Products at or below their threshold</p>
                </div>
                <TriangleAlert size={18} className="muted" />
              </div>
              {data.data.alerts.length ? (
                <div className="list-rows">
                  {data.data.alerts.slice(0, 5).map((p) => (
                    <Link
                      key={p._id}
                      className="list-row"
                      to={`/products?search=${encodeURIComponent(p.sku)}`}
                    >
                      <span>
                        <strong>{p.name}</strong>
                        <small>{p.quantity} units remaining</small>
                      </span>
                      <StockBadge product={p} />
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty title="No stock alerts">Your stock levels are within thresholds.</Empty>
              )}
            </section>
            <section className="panel full-width">
              <div className="panel-heading">
                <div>
                  <h2>Recent movements</h2>
                  <p>Latest changes to inventory quantities</p>
                </div>
                <Link className="text-link" to="/history">
                  <ArrowDownUp size={15} /> History
                </Link>
              </div>
              {data.data.recent.movements.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Type</th>
                        <th>Quantity</th>
                        <th>Performed by</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.recent.movements.map((m) => (
                        <tr key={m._id}>
                          <td>
                            <strong>{m.productName}</strong>
                            <small>{m.sku}</small>
                          </td>
                          <td>
                            <MovementBadge type={m.type} />
                          </td>
                          <td>{m.quantity}</td>
                          <td>{m.performedBy?.name || 'Former user'}</td>
                          <td>{date(m.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty title="No movements yet">Stock changes will appear here.</Empty>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
export function Reports() {
  const report = useResource(() => get('/reports/inventory'), []);
  return (
    <>
      <PageTitle
        eyebrow="Insights"
        title="Inventory reports"
        description="Analyze current inventory and the last 30 days of movement."
      />
      {report.loading ? (
        <Loading />
      ) : report.error ? (
        <ErrorState message={report.error} retry={report.refresh} />
      ) : (
        <>
          <StatCards stats={report.data.summary} />
          <InventoryCharts {...report.data} />
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Category breakdown</h2>
                <p>Product counts and units by category</p>
              </div>
            </div>
            {report.data.categories.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Products</th>
                      <th>Units</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.data.categories.map((c) => (
                      <tr key={c._id}>
                        <td>{c.name}</td>
                        <td>{number(c.count)}</td>
                        <td>{number(c.units)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="No categories">Create a category to begin reporting.</Empty>
            )}
          </section>
        </>
      )}
    </>
  );
}

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Empty, number } from './common';

const colors = ['#5145cd', '#818cf8', '#38b2ac', '#f3b45e', '#df7ca8', '#8493a9'];
export function InventoryCharts({ categories = [], movement = [] }) {
  const populated = categories.filter((c) => c.units > 0);
  const byDay = new Map();
  for (const item of movement) {
    const day = item._id.day;
    const row = byDay.get(day) || { day, 'Stock in': 0, 'Stock out': 0, Adjustment: 0 };
    row[{ STOCK_IN: 'Stock in', STOCK_OUT: 'Stock out', ADJUSTMENT: 'Adjustment' }[item._id.type]] =
      item.quantity;
    byDay.set(day, row);
  }
  const trend = movement.length
    ? Array.from({ length: 30 }, (_, index) => {
        const day = new Date();
        day.setUTCDate(day.getUTCDate() - (29 - index));
        const key = day.toISOString().slice(0, 10);
        return byDay.get(key) || { day: key, 'Stock in': 0, 'Stock out': 0, Adjustment: 0 };
      })
    : [];
  return (
    <div className="chart-grid">
      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h2>Stock movement</h2>
            <p>Units moved in the last 30 days</p>
          </div>
          <span className="tag">30 days</span>
        </div>
        {trend.length ? (
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 12, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="stockFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6558e8" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#6558e8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e9f1" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#697386' }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis tick={{ fontSize: 11, fill: '#697386' }} allowDecimals={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="Stock in"
                  stroke="#5145cd"
                  fill="url(#stockFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="Stock out"
                  stroke="#29a69a"
                  fill="#29a69a"
                  fillOpacity={0.08}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="Adjustment"
                  stroke="#d99a36"
                  fill="#d99a36"
                  fillOpacity={0.04}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty title="No recent movements">Stock activity will appear here.</Empty>
        )}
        <div className="legend">
          <span>
            <i style={{ background: '#5145cd' }} />
            Stock in
          </span>
          <span>
            <i style={{ background: '#29a69a' }} />
            Stock out
          </span>
          <span>
            <i style={{ background: '#d99a36' }} />
            Adjustment
          </span>
        </div>
      </section>
      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h2>Stock by category</h2>
            <p>Distribution of inventory units</p>
          </div>
        </div>
        {populated.length ? (
          <>
            <div className="donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={populated}
                    dataKey="units"
                    nameKey="name"
                    innerRadius="60%"
                    outerRadius="88%"
                    paddingAngle={2}
                  >
                    {populated.map((c, i) => (
                      <Cell key={c._id} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="category-legend">
              {populated.map((c, i) => (
                <div key={c._id}>
                  <span>
                    <i style={{ background: colors[i % colors.length] }} />
                    {c.name}
                  </span>
                  <strong>{number(c.units)}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <Empty title="No stock distribution">Add products with stock to see categories.</Empty>
        )}
      </section>
    </div>
  );
}

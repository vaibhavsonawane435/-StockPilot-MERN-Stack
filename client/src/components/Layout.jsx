import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Boxes,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Tags,
  Truck,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { get } from '../services/api';
import { useResource } from './common';

const groups = [
  {
    label: 'Workspace',
    items: [
      ['/dashboard', 'Overview', LayoutDashboard],
      ['/products', 'Products', Package],
      ['/categories', 'Categories', Tags],
      ['/stock', 'Stock control', Truck],
      ['/history', 'Movement history', ClipboardList]
    ]
  },
  { label: 'Insights', items: [['/reports', 'Reports', ChartNoAxesCombined]] }
];
export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Boxes size={23} strokeWidth={2.2} />
      </span>
      <span>StockPilot</span>
    </div>
  );
}
export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState('');
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState('');
  const alerts = useResource(() => get('/dashboard/alerts'), [pathname]);
  const title =
    groups.flatMap((g) => g.items).find(([path]) => pathname.startsWith(path))?.[1] || 'Workspace';
  function searchProducts(event) {
    event.preventDefault();
    navigate('/products' + (search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''));
    setMobile(false);
  }
  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <Brand />
        <button
          className="mobile-close icon-button"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        >
          <X size={20} />
        </button>
        <div className="workspace-label">
          <span className="workspace-icon">
            <Boxes size={17} />
          </span>
          <span>
            <strong>Inventory workspace</strong>
            <small>Business console</small>
          </span>
        </div>
        <nav>
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map(([path, label, Icon]) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={() => {
                    setMobile(false);
                    setMenu('');
                  }}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={19} strokeWidth={1.8} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">{user?.name?.[0]?.toUpperCase()}</span>
          <span>
            <strong>{user?.name}</strong>
            <small>{user?.role?.replace('_', ' ')}</small>
          </span>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <b>/</b>
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <form className="global-search" onSubmit={searchProducts}>
              <Search size={17} />
              <input
                aria-label="Search products"
                placeholder="Search products…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
            <div className="popover-wrap">
              <button
                className="icon-button notification"
                aria-label="Stock alerts"
                aria-expanded={menu === 'alerts'}
                onClick={() => setMenu(menu === 'alerts' ? '' : 'alerts')}
              >
                <Bell size={20} />
                {!!alerts.data?.length && <i />}
              </button>
              {menu === 'alerts' && (
                <div className="popover">
                  <strong>Stock alerts</strong>
                  {alerts.error ? (
                    <p>{alerts.error}</p>
                  ) : alerts.data?.length ? (
                    alerts.data.slice(0, 5).map((p) => (
                      <button
                        key={p._id}
                        onClick={() => {
                          navigate(`/products?search=${encodeURIComponent(p.sku)}`);
                          setMenu('');
                        }}
                      >
                        {p.name} · {p.quantity} units
                      </button>
                    ))
                  ) : (
                    <p>No stock alerts.</p>
                  )}
                </div>
              )}
            </div>
            <div className="popover-wrap">
              <button
                className="profile-button"
                aria-label="User menu"
                aria-expanded={menu === 'profile'}
                onClick={() => setMenu(menu === 'profile' ? '' : 'profile')}
              >
                <span className="avatar">{user?.name?.[0]?.toUpperCase()}</span>
                <ChevronDown size={15} />
              </button>
              {menu === 'profile' && (
                <div className="popover">
                  <strong>{user?.name}</strong>
                  <p>{user?.email}</p>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                  >
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

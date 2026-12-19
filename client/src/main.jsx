import { createRoot } from 'react-dom/client';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import { Loading, PageTitle } from './components/common';
import Auth from './pages/Auth';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Stock from './pages/Stock';
import History from './pages/History';
import './styles.css';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Reports = lazy(() =>
  import('./pages/Dashboard').then((module) => ({ default: module.Reports }))
);

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/login" element={<Auth key="login" mode="login" />} />
              <Route path="/register" element={<Auth key="register" mode="register" />} />
              <Route element={<Protected />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/stock" element={<Stock />} />
                <Route path="/history" element={<History />} />
                <Route path="/reports" element={<Reports />} />
                <Route
                  path="*"
                  element={
                    <PageTitle
                      title="Page not found"
                      description="Use the navigation to return to your workspace."
                    />
                  }
                />
              </Route>
            </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
createRoot(document.getElementById('root')).render(<App />);

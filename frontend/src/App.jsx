import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import Success from './pages/Success';
import Cancel from './pages/Cancel';
import NotFound from './pages/NotFound';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProductForm from './pages/ProductForm';
import StoreFooter from './components/StoreFooter';

const Checkout = lazy(() => import('./pages/Checkout'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));

function RouteFallback() {
  return (
    <div role="status" className="ui-container py-16 text-center text-sm text-graphite-500">
      Cargando...
    </div>
  );
}

function StorefrontRoutes() {
  return (
    <>
      <Header />
      <div className="flex min-h-[calc(100vh-4rem)] flex-col">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile" element={<Profile />} />
          <Route
            path="/checkout"
            element={(
              <Suspense fallback={<RouteFallback />}>
                <Checkout />
              </Suspense>
            )}
          />
          <Route path="/products/:id/edit" element={<ProductForm />} />
          <Route path="/products/new" element={<ProductForm />} />
          <Route path="/success" element={<Success />} />
          <Route path="/cancel" element={<Cancel />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <StoreFooter />
      </div>
    </>
  );
}

function App() {
  return (
      <AuthProvider>
    <CartProvider>
      <Routes>
        <Route
          path="/admin/*"
          element={(
            <Suspense fallback={<RouteFallback />}>
              <AdminLayout />
            </Suspense>
          )}
        >
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>
        <Route path="*" element={<StorefrontRoutes />} />
      </Routes>
    </CartProvider>
    </AuthProvider>
  );
}

export default App;
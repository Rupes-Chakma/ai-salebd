import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import { ThemeProvider } from "./context/ThemeContext";
import AdminRoute from "./routes/AdminRoute";

// Lazy Customer Layout
const MainLayout = lazy(() => import("./components/layout/MainLayout"));

// Lazy Customer Pages
const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Shop = lazy(() => import("./pages/Shop"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Account = lazy(() => import("./pages/Account"));
const Category = lazy(() => import("./pages/Category"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Addresses = lazy(() => import("./pages/Addresses"));
const Contact = lazy(() => import("./pages/Contact"));
const FAQ = lazy(() => import("./pages/FAQ"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));

// Lazy Product Details
const ProductDetails = lazy(
  () => import("./components/products/ProductDetails"),
);

// Lazy Admin Layout & Pages
const AdminLayout = lazy(() => import("./admin/layout/AdminLayout"));
const AdminLogin = lazy(() => import("./admin/pages/AdminLogin"));
const Dashboard = lazy(() => import("./admin/pages/Dashboard"));
const Products = lazy(() => import("./admin/pages/Products"));
const AddProduct = lazy(() => import("./admin/pages/AddProduct"));
const Orders = lazy(() => import("./admin/pages/Orders"));
const OrderDetails = lazy(() => import("./admin/pages/OrderDetails"));
const EditProduct = lazy(() => import("./admin/pages/EditProduct"));
const Categories = lazy(() => import("./admin/pages/Categories"));

// Scroll to top whenever route changes
function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname, search, hash]);

  return null;
}

// Loading fallback
function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-500/20 border-t-green-500" />

        <p className="text-sm font-medium text-gray-500">
          Loading AI-SaleBD...
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <ScrollToTop />

      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ADMIN LOGIN - PUBLIC */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* PROTECTED ADMIN ROUTES */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />

              <Route path="products" element={<Products />} />

              <Route path="products/add" element={<AddProduct />} />

              <Route path="products/edit/:id" element={<EditProduct />} />

              <Route path="orders" element={<Orders />} />

              <Route path="orders/:orderId" element={<OrderDetails />} />

              <Route path="categories" element={<Categories />} />
            </Route>
          </Route>

          {/* CUSTOMER ROUTES */}
          <Route
            path="/"
            element={
              <MainLayout>
                <Home />
              </MainLayout>
            }
          />

          <Route
            path="/about"
            element={
              <MainLayout>
                <About />
              </MainLayout>
            }
          />

          <Route
            path="/shop"
            element={
              <MainLayout>
                <Shop />
              </MainLayout>
            }
          />

          {/* PRODUCT DETAILS */}
          <Route
            path="/product/:id"
            element={
              <MainLayout>
                <ProductDetails />
              </MainLayout>
            }
          />

          <Route
            path="/category/product/:id"
            element={
              <MainLayout>
                <ProductDetails />
              </MainLayout>
            }
          />

          {/* CATEGORY */}
          <Route
            path="/category/:slug"
            element={
              <MainLayout>
                <Category />
              </MainLayout>
            }
          />

          {/* SEARCH */}
          <Route
            path="/search"
            element={
              <MainLayout>
                <SearchResults />
              </MainLayout>
            }
          />

          {/* CART */}
          <Route
            path="/cart"
            element={
              <MainLayout>
                <Cart />
              </MainLayout>
            }
          />

          {/* CHECKOUT */}
          <Route
            path="/checkout"
            element={
              <MainLayout>
                <Checkout />
              </MainLayout>
            }
          />

          {/* ORDER SUCCESS */}
          <Route
            path="/order-success"
            element={
              <MainLayout>
                <OrderSuccess />
              </MainLayout>
            }
          />

          {/* MY ORDERS */}
          <Route
            path="/my-orders"
            element={
              <MainLayout>
                <MyOrders />
              </MainLayout>
            }
          />

          {/* CUSTOMER AUTHENTICATION */}
          <Route
            path="/login"
            element={
              <MainLayout>
                <Login />
              </MainLayout>
            }
          />

          <Route
            path="/register"
            element={
              <MainLayout>
                <Register />
              </MainLayout>
            }
          />

          <Route
            path="/forgot-password"
            element={
              <MainLayout>
                <ForgotPassword />
              </MainLayout>
            }
          />

          <Route
            path="/reset-password"
            element={
              <MainLayout>
                <ResetPassword />
              </MainLayout>
            }
          />

          {/* ACCOUNT */}
          <Route
            path="/account"
            element={
              <MainLayout>
                <Account />
              </MainLayout>
            }
          />

          <Route
            path="/addresses"
            element={
              <MainLayout>
                <Addresses />
              </MainLayout>
            }
          />

          {/* INFORMATION PAGES */}
          <Route
            path="/contact"
            element={
              <MainLayout>
                <Contact />
              </MainLayout>
            }
          />

          <Route
            path="/faq"
            element={
              <MainLayout>
                <FAQ />
              </MainLayout>
            }
          />

          <Route
            path="/refund-policy"
            element={
              <MainLayout>
                <RefundPolicy />
              </MainLayout>
            }
          />

          <Route
            path="/terms"
            element={
              <MainLayout>
                <Terms />
              </MainLayout>
            }
          />

          <Route
            path="/privacy-policy"
            element={
              <MainLayout>
                <PrivacyPolicy />
              </MainLayout>
            }
          />

          {/* NOT FOUND */}
          <Route
            path="*"
            element={
              <MainLayout>
                <NotFound />
              </MainLayout>
            }
          />
        </Routes>
      </Suspense>
    </ThemeProvider>
  );
}

export default App;

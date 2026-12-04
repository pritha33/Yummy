import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate
} from "react-router-dom";

// Existing components
import Header from "./components/Header";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";

// Public
import Home from "./pages/public/Home";
import MenuPage from "./pages/public/MenuPage";
import Login from "./pages/public/Login";
import Signup from "./pages/public/Signup";
import ProfilePage from "./pages/public/ProfilePage";
import FoodDetailsPage from "./pages/public/FoodDetailsPage"; 
import AboutPage from "./pages/public/AboutPage";

// Customer
import CartPage from "./pages/customer/CartPage";
import OrdersPage from "./pages/customer/OrdersPage";
import OrderTrackingPage from "./pages/customer/OrderTrackingPage";

// Delivery
import DeliveryOrdersPage from "./pages/delivery/DeliveryOrdersPage";
import DeliveryEarningsPage from "./pages/delivery/DeliveryEarningsPage";
import DeliveryProfilePage from "./pages/delivery/DeliveryProfilePage";

// Admin
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import KitchenOrdersPage from "./pages/admin/KitchenOrdersPage";
import AdminMenuPage from "./pages/admin/AdminMenuPage";
import AdminReviewsPage from "./pages/admin/AdminReviewsPage";
import AdminStaffPage from "./pages/admin/AdminStaffPage";
import AddFoodPage from "./pages/admin/AddFoodPage";
import AdminNotificationsPage from "./pages/admin/AdminNotificationsPage";
import AddStaffPage from "./pages/admin/AddStaffPage";


// Cart context
import { CartProvider } from "./context/CartContext";
import { clearAuth, getAuthToken, getAuthUser, saveAuth, updateAuth } from "./utils/authStorage";

// CSS
import "./order-menu.css";


// Protect pages according to user role
function ProtectedRoute({ user, allowedRoles, children }) {
  if (!user) {
    const loginPath = allowedRoles.includes("delivery")
      ? "/delivery/login"
      : allowedRoles.includes("admin")
      ? "/admin/login"
      : "/login";
    return <Navigate to={loginPath} replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}


function AppContent() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authRole, setAuthRole] = useState("customer");
  const [authMode, setAuthMode] = useState("login");

  const [user, setUser] = useState(getAuthUser);
  const [hasPlacedFirstOrder, setHasPlacedFirstOrder] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const key = user?.id ? `yummyFirstOrderPlaced:${user.id}` : "";
    setHasPlacedFirstOrder(Boolean(key && localStorage.getItem(key) === "true"));
  }, [user?.id]);

  // Open login/signup modal from URL
  useEffect(() => {
    if (
      location.pathname === "/login" ||
      location.pathname === "/signup" ||
      location.pathname === "/admin/login" ||
      location.pathname === "/delivery/login" ||
      location.pathname === "/delivery/signup"
    ) {
      if (location.pathname === "/admin/login") {
        setAuthRole("admin");
        setAuthMode("login");
        setAuthOpen(true);
        return;
      }

      const isDeliveryAuth = location.pathname.startsWith("/delivery/");
      setAuthRole(isDeliveryAuth ? "delivery" : "customer");
      setAuthMode(location.pathname.endsWith("/signup") ? "signup" : "login");
      setAuthOpen(true);
    }
  }, [location.pathname]);

  // Check existing authentication session
  useEffect(() => {
    const token = getAuthToken();

    if (!token && user) {
      setUser(null);
    }
  }, []);

  // Open authentication modal
  function openAuth(role = "customer", mode = "login") {
    setAuthRole(role);
    setAuthMode(mode);
    setAuthOpen(true);

    if (role === "admin") {
      navigate("/admin/login");
      return;
    }
    if (role === "delivery") {
      navigate(mode === "signup" ? "/delivery/signup" : "/delivery/login");
      return;
    }
    navigate(mode === "signup" ? "/signup" : "/login");
  }

  function handleAuthModeChange(mode) {
    setAuthMode(mode);
    if (authRole === "delivery") {
      navigate(mode === "signup" ? "/delivery/signup" : "/delivery/login");
    } else if (authRole === "customer") {
      navigate(mode === "signup" ? "/signup" : "/login");
    }
  }

  // Successful login with perfect role-based redirect
  function handleAuthenticated(data, remember = true) {
    saveAuth(data, remember);
    setUser(data.user);
    setAuthOpen(false);

    // Redirect Admins to Dashboard, Delivery to Delivery, Customers to Home
    if (data.user.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    } else if (data.user.role === "delivery") {
      navigate("/delivery/orders", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  }

  function updateAuthenticatedUser(data) {
    updateAuth(data);
    setUser(data.user);
  }

  function markFirstOrderPlaced() {
    if (user?.role === "customer" && user.id) {
      localStorage.setItem(`yummyFirstOrderPlaced:${user.id}`, "true");
      setHasPlacedFirstOrder(true);
    }
  }

  // Logout
  function logout() {
    clearAuth();
    setUser(null);
    setAuthOpen(false);
    navigate("/", { replace: true });
  }

  // Close authentication modal
  function closeAuth() {
    setAuthOpen(false);

    if (
      location.pathname === "/login" ||
      location.pathname === "/signup" ||
      location.pathname === "/admin/login" ||
      location.pathname === "/delivery/login" ||
      location.pathname === "/delivery/signup"
    ) {
      navigate("/", { replace: true });
    }
  }

  // ⭐ Check if current route is ANY Admin route (including /admin/login)
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isAuthRoute = [
    "/login",
    "/signup",
    "/admin/login",
    "/delivery/login",
    "/delivery/signup"
  ].includes(location.pathname);

  return (
    <div className="app-shell">
      {/* Hide Customer Header if we are inside ANY Admin route */}
      {!isAdminRoute && !isAuthRoute && <Header user={user} openAuth={openAuth} logout={logout} hasPlacedFirstOrder={hasPlacedFirstOrder} />}

      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home user={user} openAuth={openAuth} />} />
        <Route path="/login" element={<Home user={user} openAuth={openAuth} />} />
        <Route path="/signup" element={<Home user={user} openAuth={openAuth} />} />
        <Route path="/admin/login" element={<Home user={user} openAuth={openAuth} />} />
        <Route path="/delivery/login" element={<Home user={user} openAuth={openAuth} />} />
        <Route path="/delivery/signup" element={<Home user={user} openAuth={openAuth} />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/food/:id" element={<FoodDetailsPage />} />

        {/* Profile (any logged-in role) */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute user={user} allowedRoles={["customer", "delivery", "admin"]}>
              <ProfilePage user={user} logout={logout} openAuth={openAuth} />
            </ProtectedRoute>
          }
        />

        {/* Customer Routes */}
        <Route
          path="/cart"
          element={
            <ProtectedRoute user={user} allowedRoles={["customer"]}>
              <CartPage user={user} onOrderPlaced={markFirstOrderPlaced} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute user={user} allowedRoles={["customer"]}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute user={user} allowedRoles={["customer"]}>
              <OrderTrackingPage />
            </ProtectedRoute>
          }
        />

        {/* Delivery Routes */}
        <Route
          path="/delivery/orders"
          element={
            <ProtectedRoute user={user} allowedRoles={["delivery"]}>
              <DeliveryOrdersPage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery/earnings"
          element={
            <ProtectedRoute user={user} allowedRoles={["delivery"]}>
              <DeliveryEarningsPage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery/profile"
          element={
            <ProtectedRoute user={user} allowedRoles={["delivery"]}>
              <DeliveryProfilePage user={user} onUserUpdated={updateAuthenticatedUser} logout={logout} />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes (Wrapped in AdminLayout for docked nav) */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AdminDashboard />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <KitchenOrdersPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/menu"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AdminMenuPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/staff"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AdminStaffPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reviews"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AdminReviewsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/add-food"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AddFoodPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/notifications"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AdminNotificationsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/add-staff"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user}>
                <AddStaffPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />

        {/* Unknown URL fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Hide Customer Footer if we are inside ANY Admin route */}
      {!isAdminRoute && user?.role !== "delivery" && <Footer openAuth={openAuth} />}

      <AuthModal
        open={authOpen}
        onClose={closeAuth}
        initialRole={authRole}
        initialMode={authMode}
        onAuthenticated={handleAuthenticated}
        onModeChange={handleAuthModeChange}
      />
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}
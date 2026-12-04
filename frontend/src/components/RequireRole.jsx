import { Navigate } from "react-router-dom";

export default function RequireRole({ roles, children }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  // Not logged in? → send to login
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Logged in but wrong role? → send to home
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  // All good — show the page
  return children;
}
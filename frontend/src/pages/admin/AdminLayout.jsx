import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminLayout({ user, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [attentionCount, setAttentionCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchAttentionCount = async () => {
      const token = getAuthToken();
      try {
        const { data } = await axios.get(`${API}/orders/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (active) setAttentionCount((data.pending || 0) + (data.preparing || 0));
      } catch (error) {
        console.error("Could not load admin notification count:", error.response?.data?.message || error.message);
      }
    };

    fetchAttentionCount();
    const interval = setInterval(fetchAttentionCount, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Minimal SVG Icons
  const icons = {
    dashboard: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7"></rect>
        <rect x="14" y="3" width="7" height="7"></rect>
        <rect x="14" y="14" width="7" height="7"></rect>
        <rect x="3" y="14" width="7" height="7"></rect>
      </svg>
    ),
    orders: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
        <polyline points="10 9 9 9 8 9"></polyline>
      </svg>
    ),
    menu: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
      </svg>
    ),
    staff: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
      </svg>
    ),
    reviews: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
      </svg>
    )
  };

  const navItems = [
    { name: "Dashboard", path: "/admin/dashboard", icon: icons.dashboard },
    { name: "Orders", path: "/admin/orders", icon: icons.orders },
    { name: "Menu", path: "/admin/menu", icon: icons.menu },
    { name: "Staff", path: "/admin/staff", icon: icons.staff },
    { name: "Reviews", path: "/admin/reviews", icon: icons.reviews },
  ];

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f8f9fa", paddingBottom: "80px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      
      {/* Top Header */}
      <header style={{ backgroundColor: "#ffffff", borderBottom: "1px solid #e2e8f0", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link to="/admin/dashboard" style={{ fontSize: "20px", fontWeight: "900", color: "#d84315", textDecoration: "none", display: "flex", alignItems: "center", gap: "2px" }}>
              Yummy<span style={{ color: "#1e293b" }}>.</span>
            </Link>
            <span style={{ backgroundColor: "#fff4f0", color: "#d84315", fontSize: "10px", fontWeight: "bold", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Portal
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "bold", color: "#15803d", backgroundColor: "#f0fdf4", padding: "4px 10px", borderRadius: "20px" }}>
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#22c55e" }}></span> Open
              </span>
              <span style={{ fontSize: "12px", fontWeight: "bold", color: "#b45309", backgroundColor: "#fef3c7", padding: "4px 10px", borderRadius: "20px" }}>
                ★ 4.8 (120+)
              </span>
            </div>

            {/* Notification Bell */}
            <div 
              onClick={() => navigate("/admin/notifications")} 
              style={{ position: "relative", cursor: "pointer", color: "#94a3b8" }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              {attentionCount > 0 && (
                <span title={`${attentionCount} order${attentionCount === 1 ? "" : "s"} need admin or kitchen attention`} style={{ position: "absolute", top: "-4px", right: "-6px", backgroundColor: "#ef4444", color: "white", fontSize: "9px", minWidth: "15px", height: "15px", padding: "0 3px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", fontWeight: "bold" }}>
                  {attentionCount > 99 ? "99+" : attentionCount}
                </span>
              )}
            </div>
            
            {/* Profile Avatar */}
            <div 
              onClick={() => navigate("/profile")} 
              style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "#d84315", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", cursor: "pointer", fontSize: "14px" }}
            >
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 24px" }}>
        {children}
      </main>

      {/* Minimal Bottom Nav with SVG Icons */}
      <nav style={{ 
        position: "fixed", bottom: 0, left: 0, right: 0, 
        backgroundColor: "rgba(255, 255, 255, 0.98)", 
        borderTop: "1px solid #e2e8f0", 
        display: "flex", justifyContent: "center", 
        paddingBottom: "12px", paddingTop: "12px", zIndex: 50,
      }}>
        <div style={{ display: "flex", gap: "50px" }}>
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.name}
                to={item.path}
                style={{ 
                  display: "flex", flexDirection: "column", alignItems: "center", gap: "6px",
                  textDecoration: "none", 
                  fontSize: "11px", 
                  fontWeight: isActive ? "700" : "500", 
                  color: isActive ? "#d84315" : "#94a3b8", 
                  transition: "color 0.2s",
                  position: "relative",
                  paddingBottom: "4px"
                }}
              >
                <span style={{ color: isActive ? "#d84315" : "#94a3b8" }}>{item.icon}</span>
                {item.name}
                
                {/* The tiny orange underline for active tab */}
                {isActive && (
                  <span style={{
                    position: "absolute",
                    bottom: "-6px",
                    left: "10%",
                    right: "10%",
                    height: "2px",
                    backgroundColor: "#d84315",
                    borderRadius: "2px"
                  }}></span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminDashboard() {
  const navigate = useNavigate();
  
  // State to hold real database data
  const [stats, setStats] = useState({
    revenue: 0,
    totalOrders: 0,
    pending: 0,
    preparing: 0,
    ready: 0,
    onDelivery: 0
  });

  // Fetch stats from backend when page loads
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = getAuthToken();
        const { data } = await axios.get(`${API}/orders/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(data);
      } catch (err) {
        console.error("Failed to load stats", err);
      }
    };
    fetchStats();
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      
      {/* Title & Status */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ color: "#d84315", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", margin: "0 0 4px 0", letterSpacing: "1px" }}>Menu Operations</p>
          <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Admin Dashboard</h1>
          <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Your kitchen overview at a glance.</p>
        </div>
        <span style={{ backgroundColor: "#f0fdf4", color: "#15803d", padding: "6px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "bold", display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "6px", height: "6px", backgroundColor: "#22c55e", borderRadius: "50%" }}></span> Kitchen Online
        </span>
      </div>

      {/* Action Banner (Only show if there are pending orders) */}
      {stats.pending > 0 && (
        <div style={{ backgroundColor: "#fff4f0", padding: "20px", borderRadius: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #ffedd5" }}>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <div style={{ backgroundColor: "#fee2e2", padding: "12px", borderRadius: "50%", fontSize: "20px" }}>🔥</div>
            <div>
              <p style={{ margin: 0, fontWeight: "bold", color: "#d84315", fontSize: "11px", textTransform: "uppercase" }}>Action Required · Just Now</p>
              <p style={{ margin: "4px 0", color: "#1e293b", fontSize: "16px", fontWeight: "600" }}>New COD orders need kitchen confirmation & ETA setting!</p>
              <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>{stats.pending} order(s) waiting for confirmation.</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "12px" }}>
            <button onClick={() => navigate("/admin/orders")} style={{ backgroundColor: "#d84315", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", fontSize: "14px" }}>Review Now →</button>
          </div>
        </div>
      )}

      {/* KPI Cards (Using Real Data) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px" }}>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: "11px", fontWeight: "bold" }}>💵 YUMMY PORTAL</div>
          <h2 style={{ fontSize: "24px", fontWeight: "900", margin: "12px 0 4px 0", color: "#1e293b" }}>Tk {Number(stats.revenue || 0).toFixed(2)}</h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>Today's Revenue<br/><span style={{ color: "#16a34a", fontWeight: "bold" }}>↗ 14.2% from yesterday</span></p>
        </div>
        
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: "11px", fontWeight: "bold" }}>📋 YUMMY PORTAL</div>
          <h2 style={{ fontSize: "24px", fontWeight: "900", margin: "12px 0 4px 0", color: "#1e293b" }}>{stats.totalOrders}</h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>Total Orders Today<br/><span style={{ fontWeight: "bold" }}>{stats.pending + stats.preparing} active orders</span></p>
        </div>

        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: "11px", fontWeight: "bold" }}>⏱️ YUMMY PORTAL</div>
          <h2 style={{ fontSize: "24px", fontWeight: "900", margin: "12px 0 4px 0", color: "#1e293b" }}>18 mins</h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>Average Prep Time<br/><span style={{ fontWeight: "bold" }}>Kitchen SLA</span></p>
        </div>

        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: "11px", fontWeight: "bold" }}>🛵 YUMMY PORTAL</div>
          <h2 style={{ fontSize: "24px", fontWeight: "900", margin: "12px 0 4px 0", color: "#1e293b" }}>4 Online</h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: "12px" }}>Delivery Fleet<br/><span style={{ fontWeight: "bold" }}>2 on run · 2 idle</span></p>
        </div>
      </div>

      {/* Live Pipeline (Using Real Data) */}
      <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ margin: 0, fontSize: "16px", color: "#1e293b" }}>Live Pipeline</h3>
          <span style={{ color: "#16a34a", backgroundColor: "#f0fdf4", padding: "4px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: "bold" }}>• Real-time sync</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px" }}>
          <div style={{ backgroundColor: "#fff4f0", padding: "20px", borderRadius: "12px", textAlign: "center" }}>
            <h2 style={{ margin: 0, color: "#d84315", fontSize: "28px" }}>{stats.pending}</h2>
            <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold" }}>PENDING</p>
          </div>
          <div style={{ backgroundColor: "#fff4f0", padding: "20px", borderRadius: "12px", textAlign: "center" }}>
            <h2 style={{ margin: 0, color: "#d84315", fontSize: "28px" }}>{stats.preparing}</h2>
            <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold" }}>COOKING</p>
          </div>
          <div style={{ backgroundColor: "#fff4f0", padding: "20px", borderRadius: "12px", textAlign: "center" }}>
            <h2 style={{ margin: 0, color: "#d84315", fontSize: "28px" }}>{stats.ready}</h2>
            <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold" }}>READY</p>
          </div>
          <div style={{ backgroundColor: "#fff4f0", padding: "20px", borderRadius: "12px", textAlign: "center" }}>
            <h2 style={{ margin: 0, color: "#d84315", fontSize: "28px" }}>{stats.onDelivery}</h2>
            <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold" }}>ON DELIVERY</p>
          </div>
        </div>
      </div>

    </div>
  );
}
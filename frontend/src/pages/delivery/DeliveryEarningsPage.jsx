import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "14px",
  padding: "20px",
  boxShadow: "0 4px 14px #17203308"
};

export default function DeliveryEarningsPage({ user }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEarnings = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/orders/delivery/dashboard`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setDashboard(data);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load rider earnings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEarnings();
  }, [fetchEarnings]);

  const earnings = dashboard?.earnings || {};
  const history = dashboard?.history || [];
  const perDelivery = Number(earnings.perDelivery ?? 60);

  return (
    <main style={{ width: "min(1100px, 94%)", margin: "28px auto 50px", display: "grid", gap: "20px", color: "#1e293b" }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <span style={{ color: "#d84315", fontSize: "12px", fontWeight: 800, letterSpacing: "1px" }}>RIDER PORTAL</span>
          <h1 style={{ margin: "5px 0", fontSize: "30px" }}>Earnings</h1>
          <p style={{ margin: 0, color: "#64748b" }}>Hi {user?.name || "Rider"}, each completed delivery earns Tk 60.</p>
        </div>
      </header>

      {error && <p role="alert" style={{ margin: 0, padding: "12px", background: "#fee2e2", color: "#b91c1c", borderRadius: "8px" }}>{error}</p>}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px" }}>
        <article style={cardStyle}>
          <div style={{ color: "#64748b", fontSize: "13px" }}>Total earnings</div>
          <strong style={{ display: "block", fontSize: "30px", marginTop: "6px" }}>
            Tk {Number(earnings.total || 0).toFixed(2)}
          </strong>
        </article>
        <article style={cardStyle}>
          <div style={{ color: "#64748b", fontSize: "13px" }}>Completed deliveries</div>
          <strong style={{ display: "block", fontSize: "30px", marginTop: "6px" }}>
            {earnings.completedDeliveries || 0}
          </strong>
        </article>
        <article style={cardStyle}>
          <div style={{ color: "#64748b", fontSize: "13px" }}>Earning per delivery</div>
          <strong style={{ display: "block", fontSize: "30px", marginTop: "6px" }}>
            Tk {perDelivery.toFixed(2)}
          </strong>
        </article>
      </section>

      <section style={{ ...cardStyle, overflowX: "auto" }}>
        <h2 style={{ margin: "0 0 14px" }}>Completed delivery earnings</h2>
        {loading ? <p style={{ color: "#64748b" }}>Loading earnings...</p> : history.length === 0 ? (
          <p style={{ color: "#64748b" }}>Earnings will appear here after you complete a delivery.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "540px" }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#64748b", fontSize: "12px" }}>
                <th style={{ padding: "10px 8px" }}>Order</th>
                <th>Date delivered</th>
                <th>Customer</th>
                <th>Earning</th>
              </tr>
            </thead>
            <tbody>
              {history.map(order => (
                <tr key={order._id} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 8px" }}>#{order._id.slice(-6).toUpperCase()}</td>
                  <td>{new Date(order.updatedAt).toLocaleString()}</td>
                  <td>{order.shippingAddress?.name || order.customer?.name || "Customer"}</td>
                  <td style={{ fontWeight: 700 }}>Tk {Number(order.riderEarning ?? perDelivery).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

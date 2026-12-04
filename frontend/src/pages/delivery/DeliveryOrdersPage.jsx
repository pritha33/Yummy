import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const token = getAuthToken;
const getDeliveryError = (error, fallback) => {
  if (error.response?.status === 403 && error.response?.data?.message === "You do not have permission") {
    return "This account is not registered as a delivery partner. Sign in with your rider account.";
  }
  return error.response?.data?.message || fallback;
};
const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "14px",
  padding: "20px",
  boxShadow: "0 4px 14px #17203308"
};
const buttonStyle = {
  border: 0,
  borderRadius: "8px",
  padding: "10px 14px",
  fontWeight: 700,
  cursor: "pointer"
};

function OrderCard({ order, assigned, busy, onAccept, onRefuse, onAdvance }) {
  const nextStatus = {
    ready_for_pickup: ["picked", "Confirm food picked up"],
    picked: ["in_transit", "Start delivery"],
    in_transit: ["delivered", "Confirm delivered"]
  }[order.status];

  return (
    <article style={{ ...cardStyle, borderColor: assigned ? "#f59e0b" : "#e2e8f0" }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <strong>Order #{order._id.slice(-6).toUpperCase()}</strong>
          <div style={{ color: "#64748b", fontSize: "13px", marginTop: "5px" }}>
            {new Date(order.createdAt).toLocaleString()}
          </div>
        </div>
        <span style={{ alignSelf: "flex-start", background: "#f1f5f9", borderRadius: "20px", padding: "6px 10px", fontSize: "12px", fontWeight: 700 }}>
          {order.status.replaceAll("_", " ")}
        </span>
      </header>

      {assigned && (
        <p role="status" style={{ background: "#fffbeb", color: "#92400e", borderRadius: "8px", padding: "10px 12px", fontSize: "13px" }}>
          🔔 The kitchen assigned this delivery to you. Accept it or refuse the offer.
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px", margin: "16px 0" }}>
        <div>
          <small style={{ color: "#64748b" }}>Customer</small>
          <div style={{ fontWeight: 700 }}>{order.shippingAddress?.name || order.customer?.name || "Customer"}</div>
          <div>{order.shippingAddress?.phone || order.customer?.phone || "Phone unavailable"}</div>
        </div>
        <div>
          <small style={{ color: "#64748b" }}>Delivery address</small>
          <div>{[order.shippingAddress?.address, order.shippingAddress?.area].filter(Boolean).join(", ")}</div>
        </div>
      </div>

      <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}>
        {order.items?.map((item, index) => (
          <div key={`${item.name}-${index}`} style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px", padding: "3px 0" }}>
            <span>{item.quantity} × {item.name}</span>
            <b>Tk {Number(item.lineTotal || 0).toFixed(2)}</b>
          </div>
        ))}
      </div>

      {order.estimatedPrepTime && order.status !== "ready_for_pickup" && (
        <p style={{ color: "#92400e", fontSize: "13px" }}>
          Kitchen estimate: {order.estimatedPrepTime} minutes. {order.status === "preparing" ? "Food is being prepared; wait for the kitchen's ready confirmation." : ""}
        </p>
      )}

      <div style={{ display: "flex", gap: "9px", flexWrap: "wrap", marginTop: "16px" }}>
        {!order.deliveryPartner ? (
          <>
            <button disabled={busy} onClick={() => onAccept(order)} style={{ ...buttonStyle, background: "#15803d", color: "#fff" }}>
              {busy ? "Please wait..." : assigned ? "Accept delivery" : "Take this delivery"}
            </button>
            <button disabled={busy} onClick={() => onRefuse(order)} style={{ ...buttonStyle, background: "#fff1f2", color: "#be123c" }}>
              Refuse
            </button>
          </>
        ) : nextStatus ? (
          <button
            disabled={busy}
            onClick={() => onAdvance(order, nextStatus[0])}
            style={{ ...buttonStyle, background: nextStatus[0] === "delivered" ? "#15803d" : "#d84315", color: "#fff" }}
          >
            {busy ? "Updating..." : nextStatus[1]}
          </button>
        ) : null}
      </div>
    </article>
  );
}

export default function DeliveryOrdersPage({ user }) {
  const [dashboard, setDashboard] = useState({
    assignedOrders: [],
    availableOrders: [],
    activeOrders: [],
    history: [],
    earnings: { total: 0, completedDeliveries: 0, perDelivery: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/orders/delivery/dashboard`, {
        headers: { Authorization: `Bearer ${token()}` }
      });
      setDashboard(data);
      setError("");
    } catch (requestError) {
      setError(getDeliveryError(requestError, "Could not load rider dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 10000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const sendAction = async (order, action) => {
    setBusyOrder(order._id);
    setError("");
    try {
      if (action === "accept" || action === "refuse") {
        await axios.post(`${API}/orders/${order._id}/${action}`, {}, {
          headers: { Authorization: `Bearer ${token()}` }
        });
      } else {
        await axios.patch(`${API}/orders/${order._id}/status`, { status: action }, {
          headers: { Authorization: `Bearer ${token()}` }
        });
      }
      await fetchDashboard();
    } catch (requestError) {
      setError(getDeliveryError(requestError, "Could not update this delivery."));
    } finally {
      setBusyOrder("");
    }
  };

  const { earnings, assignedOrders, availableOrders, activeOrders, history } = dashboard;

  return (
    <main style={{ width: "min(1100px, 94%)", margin: "28px auto 50px", display: "grid", gap: "20px", color: "#1e293b" }}>
      <header style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <span style={{ color: "#d84315", fontSize: "12px", fontWeight: 800, letterSpacing: "1px" }}>RIDER PORTAL</span>
          <h1 style={{ margin: "5px 0", fontSize: "30px" }}>Welcome, {user?.name || "Rider"}</h1>
          <p style={{ margin: 0, color: "#64748b" }}>Manage delivery offers, active rides, earnings, and your delivery history.</p>
        </div>
      </header>

      {error && <p role="alert" style={{ margin: 0, padding: "12px", background: "#fee2e2", color: "#b91c1c", borderRadius: "8px" }}>{error}</p>}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px" }}>
        {[
          ["Available offers", availableOrders.length + assignedOrders.length],
          ["Active deliveries", activeOrders.length],
          ["Completed deliveries", earnings.completedDeliveries]
        ].map(([label, value]) => (
          <article key={label} style={{ ...cardStyle, padding: "17px 20px" }}>
            <div style={{ color: "#64748b", fontSize: "13px" }}>{label}</div>
            <strong style={{ display: "block", fontSize: "25px", marginTop: "6px" }}>{value}</strong>
          </article>
        ))}
      </section>

      <section style={{ display: "grid", gap: "12px" }}>
        <h2 style={{ margin: 0 }}>Assigned by the kitchen</h2>
        {loading && assignedOrders.length === 0 ? <p>Loading offers...</p> : assignedOrders.length === 0 ? (
          <p style={{ ...cardStyle, color: "#64748b" }}>No assigned offers right now. New assignments will appear here automatically.</p>
        ) : assignedOrders.map(order => (
          <OrderCard key={order._id} order={order} assigned busy={busyOrder === order._id}
            onAccept={(item) => sendAction(item, "accept")}
            onRefuse={(item) => sendAction(item, "refuse")}
            onAdvance={(item, status) => sendAction(item, status)} />
        ))}
      </section>

      <section style={{ display: "grid", gap: "12px" }}>
        <h2 style={{ margin: 0 }}>Your active deliveries</h2>
        {activeOrders.length === 0 ? (
          <p style={{ ...cardStyle, color: "#64748b" }}>Accept an offer to see its kitchen and delivery progress here.</p>
        ) : activeOrders.map(order => (
          <OrderCard key={order._id} order={order} busy={busyOrder === order._id}
            onAccept={(item) => sendAction(item, "accept")}
            onRefuse={(item) => sendAction(item, "refuse")}
            onAdvance={(item, status) => sendAction(item, status)} />
        ))}
      </section>

      <section style={{ display: "grid", gap: "12px" }}>
        <h2 style={{ margin: 0 }}>Available orders</h2>
        {availableOrders.length === 0 ? (
          <p style={{ ...cardStyle, color: "#64748b" }}>No open deliveries are available right now.</p>
        ) : availableOrders.map(order => (
          <OrderCard key={order._id} order={order} busy={busyOrder === order._id}
            onAccept={(item) => sendAction(item, "accept")}
            onRefuse={(item) => sendAction(item, "refuse")}
            onAdvance={(item, status) => sendAction(item, status)} />
        ))}
      </section>

      <section style={{ ...cardStyle, overflowX: "auto" }}>
        <h2 style={{ margin: "0 0 14px" }}>Delivery history</h2>
        {history.length === 0 ? <p style={{ color: "#64748b" }}>Completed deliveries will appear here.</p> : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "540px" }}>
            <thead><tr style={{ textAlign: "left", color: "#64748b", fontSize: "12px" }}>
              <th style={{ padding: "10px 8px" }}>Order</th><th>Date delivered</th><th>Customer</th><th>Earned</th>
            </tr></thead>
            <tbody>{history.map(order => (
              <tr key={order._id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={{ padding: "12px 8px" }}>#{order._id.slice(-6).toUpperCase()}</td>
                <td>{new Date(order.updatedAt).toLocaleString()}</td>
                <td>{order.shippingAddress?.name || order.customer?.name}</td>
                <td style={{ fontWeight: 700 }}>Tk {Number(order.riderEarning ?? earnings.perDelivery ?? 0).toFixed(2)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </main>
  );
}

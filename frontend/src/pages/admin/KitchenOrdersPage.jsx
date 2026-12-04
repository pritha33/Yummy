import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function KitchenOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [prepTimes, setPrepTimes] = useState({});
  const [selectedRiders, setSelectedRiders] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("All");
  const [busyOrder, setBusyOrder] = useState("");
  const ordersVersion = useRef(0);
  const fetchingOrders = useRef(false);

  const fetchOrders = async (initial = false) => {
    if (fetchingOrders.current) return;
    fetchingOrders.current = true;
    const version = ordersVersion.current;
    try {
      if (initial) setLoading(true);
      const token = getAuthToken();
      const { data } = await axios.get(`${API}/orders/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (version === ordersVersion.current) setOrders(data.orders || []);
    } catch (err) {
      console.error("Failed to fetch orders", err);
    } finally {
      fetchingOrders.current = false;
      if (initial) setLoading(false);
    }
  };

  const fetchRiders = async () => {
    try {
      const token = getAuthToken();
      const { data } = await axios.get(`${API}/orders/delivery-partners`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRiders(data.riders || []);
    } catch (err) {
      console.error("Failed to fetch delivery partners", err);
    }
  };

  const updateStatus = async (order, status, estimatedPrepTime) => {
    setActionError("");
    setBusyOrder(order._id);
    try {
      const token = getAuthToken();
      const { data } = await axios.patch(`${API}/orders/${order._id}/status`, {
        status,
        estimatedPrepTime
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      ordersVersion.current += 1;
      setOrders(current => current.map(item => item._id === order._id
        ? { ...item, status: data.order.status, estimatedPrepTime: data.order.estimatedPrepTime }
        : item));
      await fetchOrders();
    } catch (err) {
      setActionError(err.response?.data?.message || "Could not update order status.");
    } finally {
      setBusyOrder("");
    }
  };

  const assignRider = async (order) => {
    const deliveryPartnerId =
      selectedRiders[order._id] || order.assignedDeliveryPartner?._id;
    if (!deliveryPartnerId) {
      setActionError("Select a rider before sending the delivery offer.");
      return;
    }
    setActionError("");
    try {
      const token = getAuthToken();
      await axios.post(`${API}/orders/${order._id}/assign`, { deliveryPartnerId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchOrders();
    } catch (err) {
      setActionError(err.response?.data?.message || "Could not assign rider.");
    }
  };

  useEffect(() => {
    fetchOrders(true);
    fetchRiders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  // Filter orders based on tab
  const filteredOrders = filter === "All" 
    ? orders 
    : orders.filter(o => {
        if (filter === "Pending") return o.status === "pending";
        if (filter === "Confirmed") return o.status === "confirmed";
        if (filter === "Cooking") return o.status === "preparing";
        if (filter === "Ready") return o.status === "ready_for_pickup";
        if (filter === "On Delivery") return o.status === "in_transit" || o.status === "picked";
        return true;
      });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Manage Orders</h1>
          <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Review orders and manage kitchen-to-delivery progress.</p>
        </div>
        <span style={{ backgroundColor: "#f0fdf4", color: "#15803d", padding: "6px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "bold", display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "6px", height: "6px", backgroundColor: "#22c55e", borderRadius: "50%" }}></span> Live Sync: ON
        </span>
      </div>

      {/* Filter Bar */}
      <div style={{ backgroundColor: "white", padding: "12px", borderRadius: "12px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          {[
            { label: "All", count: orders.length },
            { label: "Pending", count: orders.filter(o => o.status === "pending").length },
            { label: "Confirmed", count: orders.filter(o => o.status === "confirmed").length },
            { label: "Cooking", count: orders.filter(o => o.status === "preparing").length },
            { label: "Ready", count: orders.filter(o => o.status === "ready_for_pickup").length },
            { label: "On Delivery", count: orders.filter(o => o.status === "in_transit" || o.status === "picked").length }
          ].map(tab => (
            <button 
              key={tab.label}
              onClick={() => setFilter(tab.label)}
              style={{ 
                padding: "8px 16px", borderRadius: "8px", border: "none", fontSize: "13px", fontWeight: "bold", cursor: "pointer", transition: "all 0.2s",
                backgroundColor: filter === tab.label ? "#fff4f0" : "transparent",
                color: filter === tab.label ? "#d84315" : "#64748b"
              }}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <input 
            type="text" 
            placeholder="Search ID, phone, customer..." 
            style={{ padding: "10px 16px", borderRadius: "8px", border: "1px solid #e2e8f0", width: "250px", fontSize: "13px", outline: "none" }}
          />
          <button style={{ backgroundColor: "white", border: "1px solid #e2e8f0", padding: "8px 16px", borderRadius: "8px", fontSize: "13px", fontWeight: "bold", color: "#334155", cursor: "pointer" }}>
            ⚙ COD
          </button>
          <button style={{ backgroundColor: "#fff4f0", border: "1px solid #ffedd5", padding: "8px 16px", borderRadius: "8px", fontSize: "13px", fontWeight: "bold", color: "#d84315", cursor: "pointer" }}>
            Review Pending
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {actionError && (
          <p role="alert" style={{ backgroundColor: "#fee2e2", color: "#b91c1c", padding: "12px", borderRadius: "8px", margin: 0 }}>{actionError}</p>
        )}
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>Loading orders...</div>
        ) : filteredOrders.length === 0 ? (
          <div style={{ backgroundColor: "white", padding: "60px", borderRadius: "16px", border: "1px solid #e2e8f0", textAlign: "center" }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>📭</div>
            <h3 style={{ fontSize: "18px", fontWeight: "bold", color: "#1e293b", margin: "0 0 8px 0" }}>No orders found</h3>
            <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>New customer orders will appear here.</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order._id} style={{ backgroundColor: "white", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}>
              
              {/* Order Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "4px" }}>
                    <h3 style={{ margin: 0, fontSize: "20px", fontWeight: "900", color: "#1e293b" }}>#{order._id.slice(-4).toUpperCase()}</h3>
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <span style={{ backgroundColor: order.status === "pending" ? "#fef3c7" : "#e2e8f0", color: order.status === "pending" ? "#b45309" : "#475569", padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold" }}>
                      {({
                        pending: "PENDING",
                        confirmed: "CONFIRMED",
                        preparing: "PREPARING",
                        ready_for_pickup: "READY FOR PICKUP",
                        picked: "PICKED UP BY RIDER",
                        in_transit: "IN TRANSIT",
                        delivered: "DELIVERED",
                        cancelled: "CANCELLED"
                      })[order.status] || order.status.replaceAll("_", " ").toUpperCase()}
                    </span>
                    {order.status === "pending" && (
                      <span style={{ backgroundColor: "#fee2e2", color: "#b91c1c", padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold" }}>
                        Action Required
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <h2 style={{ margin: 0, fontSize: "22px", fontWeight: "900", color: "#d84315" }}>Tk {order.total}</h2>
                  <span style={{ backgroundColor: "#f1f5f9", color: "#475569", padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "bold", marginTop: "4px", display: "inline-block" }}>
                    {order.paymentMethod}
                  </span>
                </div>
              </div>

              {/* Customer Info */}
              <div style={{ backgroundColor: "#f8fafc", borderRadius: "12px", padding: "16px", marginBottom: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <p style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: "bold", color: "#1e293b" }}>{order.shippingAddress.name}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>📞 {order.shippingAddress.phone}</p>
                </div>
                <div>
                  <p style={{ margin: "0 0 4px 0", fontSize: "13px", color: "#64748b" }}>📍 {[order.shippingAddress.address, order.shippingAddress.area].filter(Boolean).join(", ")}</p>
                  {order.note && <p style={{ margin: 0, fontSize: "12px", color: "#b45309", fontStyle: "italic" }}>Note: "{order.note}"</p>}
                </div>
              </div>

              {/* Items List */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
                {order.items?.map((item, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", color: "#334155" }}>
                    <div style={{ display: "flex", gap: "12px" }}>
                      <span style={{ fontWeight: "bold", color: "#d84315" }}>{item.quantity}x</span>
                      <span>{item.name}</span>
                    </div>
                    <span style={{ fontWeight: "bold" }}>Tk {item.lineTotal}</span>
                  </div>
                ))}
              </div>

              {/* Order Subtotal Breakdown */}
              <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px dashed #e2e8f0", paddingTop: "12px", marginBottom: "20px" }}>
                <div style={{ width: "200px", display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", color: "#64748b" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>Items Subtotal</span><span>Tk {order.subtotal}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>Delivery Fee</span><span>Tk {order.deliveryFee}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", color: "#1e293b", marginTop: "4px", fontSize: "14px" }}>
                    <span>Total</span><span>Tk {order.total}</span>
                  </div>
                </div>
              </div>

              {/* Action Area (Confirm & Set ETA) */}
              {order.status === "pending" && (
                <div style={{ backgroundColor: "#fff4f0", border: "1px solid #ffedd5", borderRadius: "12px", padding: "16px" }}>
                  <p style={{ margin: "0 0 12px", fontSize: "13px", fontWeight: "bold", color: "#d84315" }}>Confirm this order and set the kitchen preparation time.</p>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <select
                      value={prepTimes[order._id] || 25}
                      onChange={(event) => setPrepTimes({ ...prepTimes, [order._id]: event.target.value })}
                      style={{ flex: 1, padding: "10px", border: "1px solid #e2e8f0", borderRadius: "8px" }}
                    >
                      {[15, 25, 35, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
                    </select>
                    <button
                      disabled={busyOrder === order._id}
                      onClick={() => updateStatus(order, "confirmed", Number(prepTimes[order._id] || 25))}
                      style={{ flex: 2, backgroundColor: "#b91c1c", color: "white", border: "none", padding: "12px", borderRadius: "8px", fontWeight: "bold" }}
                    >
                      {busyOrder === order._id ? "Updating..." : "Confirm Order"}
                    </button>
                  </div>
                </div>
              )}

              {order.status === "confirmed" && (
                <button disabled={busyOrder === order._id} onClick={() => updateStatus(order, "preparing")} style={{ background: "#d84315", color: "white", border: 0, borderRadius: 8, padding: "11px 16px", fontWeight: "bold" }}>
                  {busyOrder === order._id ? "Updating..." : "Start Preparing"}
                </button>
              )}
              {order.status === "preparing" && (
                <button disabled={busyOrder === order._id} onClick={() => updateStatus(order, "ready_for_pickup")} style={{ background: "#15803d", color: "white", border: 0, borderRadius: 8, padding: "11px 16px", fontWeight: "bold" }}>
                  {busyOrder === order._id ? "Updating..." : "Confirm Food Ready"}
                </button>
              )}

              {["confirmed", "preparing", "ready_for_pickup"].includes(order.status) && (
                <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "14px", padding: "12px", background: "#f8fafc", borderRadius: "10px" }}>
                  {order.deliveryPartner ? (
                    <span style={{ color: "#15803d", fontWeight: "bold", fontSize: "13px" }}>
                      Rider accepted: {order.deliveryPartner.name} ({order.deliveryPartner.vehicle || "vehicle not set"})
                    </span>
                  ) : (
                    <>
                      <select
                        value={selectedRiders[order._id] || order.assignedDeliveryPartner?._id || ""}
                        onChange={(event) => setSelectedRiders({ ...selectedRiders, [order._id]: event.target.value })}
                        style={{ flex: 1, minWidth: 0, padding: "10px", border: "1px solid #e2e8f0", borderRadius: "8px" }}
                      >
                        <option value="">Select rider to assign (optional)</option>
                        {riders.map(rider => (
                          <option key={rider._id} value={rider._id}>
                            {rider.name} · {rider.vehicle || "vehicle not set"} · {rider.phone}
                          </option>
                        ))}
                      </select>
                      <button onClick={() => assignRider(order)} style={{ background: "#334155", color: "white", border: 0, borderRadius: 8, padding: "10px 14px", fontWeight: "bold" }}>
                        {order.deliveryOfferStatus === "offered" ? "Send Again" : "Assign Rider"}
                      </button>
                    </>
                  )}
                  {order.assignedDeliveryPartner && !order.deliveryPartner && (
                    <span style={{ fontSize: "12px", color: "#a16207" }}>
                      Offer sent to {order.assignedDeliveryPartner.name} · awaiting response
                    </span>
                  )}
                </div>
              )}
              {["picked", "in_transit", "delivered"].includes(order.status) && order.deliveryPartner && (
                <p style={{ margin: "14px 0 0", padding: "12px", background: "#f0fdf4", borderRadius: "10px", color: "#166534", fontSize: "13px" }}>
                  {order.status === "picked"
                    ? `${order.deliveryPartner.name} picked up this order.`
                    : order.status === "in_transit"
                    ? `${order.deliveryPartner.name} is delivering this order.`
                    : `Delivered by ${order.deliveryPartner.name}.`}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
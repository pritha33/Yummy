import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const READ_AT_KEY = "yummyAdminNotificationsReadAt";
const token = getAuthToken;

function getTimestamp(value) {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export default function AdminNotificationsPage() {
  const [filter, setFilter] = useState("All");
  const [notifications, setNotifications] = useState([]);
  const [readAt, setReadAt] = useState(() => Number(localStorage.getItem(READ_AT_KEY) || 0));
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token()}` };
      const [ordersResponse, reviewsResponse] = await Promise.all([
        axios.get(`${API}/orders/all`, { headers }),
        axios.get(`${API}/orders/admin/reviews`, { headers })
      ]);

      const orderNotifications = (ordersResponse.data.orders || []).flatMap(order => {
        const events = order.statusLog?.length
          ? order.statusLog
          : [{ status: order.status, label: order.status, createdAt: order.updatedAt }];
        const orderNumber = order._id.slice(-6).toUpperCase();

        return events.map((event, index) => ({
          id: `order:${order._id}:${event._id || index}`,
          type: "order",
          title: event.label || `Order ${String(event.status || "updated").replaceAll("_", " ")}`,
          message: [
            `Order #${orderNumber}`,
            order.shippingAddress?.name || order.customer?.name || "Customer",
            event.note
          ].filter(Boolean).join(" · "),
          createdAt: event.createdAt || order.updatedAt || order.createdAt,
          orderId: order._id,
          canMarkReady: order.status === "preparing" && index === events.length - 1
        }));
      });

      const reviewNotifications = (reviewsResponse.data.reviews || []).map(review => ({
        id: `review:${review._id}`,
        type: "review",
        title: `New ${review.rating}-Star Review`,
        message: `${review.name} reviewed ${review.food?.name || "a menu item"}: ${review.comment}`,
        createdAt: review.createdAt
      }));

      setNotifications([...orderNotifications, ...reviewNotifications]
        .sort((a, b) => getTimestamp(b.createdAt) - getTimestamp(a.createdAt)));
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const visibleNotifications = useMemo(
    () => notifications.filter(notification =>
      filter === "All" || notification.type === filter.toLowerCase().replace(/s$/, "")
    ),
    [notifications, filter]
  );
  const unreadCount = notifications.filter(notification => getTimestamp(notification.createdAt) > readAt).length;

  const markAllAsRead = () => {
    const timestamp = Date.now();
    localStorage.setItem(READ_AT_KEY, String(timestamp));
    setReadAt(timestamp);
  };

  const confirmFoodReady = async (notification) => {
    setBusyOrder(notification.orderId);
    setError("");
    try {
      await axios.patch(`${API}/orders/${notification.orderId}/status`, {
        status: "ready_for_pickup"
      }, {
        headers: { Authorization: `Bearer ${token()}` }
      });
      await fetchNotifications();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not confirm the food is ready.");
    } finally {
      setBusyOrder("");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px" }}>Notifications</h1>
          <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Live order updates and customer reviews.</p>
        </div>
        <button
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
          style={{ backgroundColor: "white", border: "1px solid #e2e8f0", padding: "10px 16px", borderRadius: "8px", fontWeight: "bold", fontSize: "13px", cursor: unreadCount ? "pointer" : "default", color: "#475569" }}
        >
          Mark all as read
        </button>
      </div>

      {error && <p role="alert" style={{ margin: 0, padding: "12px", background: "#fee2e2", color: "#b91c1c", borderRadius: "8px" }}>{error}</p>}

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {["All", "Orders", "Reviews"].map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              border: filter === tab ? "1px solid #ffedd5" : "1px solid #e2e8f0",
              fontSize: "13px",
              fontWeight: "bold",
              cursor: "pointer",
              backgroundColor: filter === tab ? "#fff4f0" : "white",
              color: filter === tab ? "#d84315" : "#64748b"
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ backgroundColor: "white", borderRadius: "16px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
        {loading ? (
          <p style={{ padding: "24px", color: "#64748b" }}>Loading notifications...</p>
        ) : visibleNotifications.length === 0 ? (
          <p style={{ padding: "24px", color: "#64748b" }}>No notifications to show.</p>
        ) : visibleNotifications.map((notification, index) => {
          const unread = getTimestamp(notification.createdAt) > readAt;
          const isOrder = notification.type === "order";

          return (
            <div
              key={notification.id}
              style={{
                display: "flex",
                gap: "16px",
                alignItems: "flex-start",
                padding: "20px 24px",
                borderBottom: index !== visibleNotifications.length - 1 ? "1px solid #f1f5f9" : "none",
                backgroundColor: unread ? "#fafaf9" : "white",
                position: "relative"
              }}
            >
              {unread && <span style={{ position: "absolute", left: "8px", top: "28px", width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#d84315" }} />}
              <div style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "18px",
                backgroundColor: isOrder ? "#fef3c7" : "#f0fdf4",
                color: isOrder ? "#b45309" : "#15803d"
              }}>
                {isOrder ? "🧾" : "⭐"}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginBottom: "4px" }}>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: "bold", color: "#1e293b" }}>{notification.title}</h4>
                  <time style={{ fontSize: "12px", color: "#94a3b8", whiteSpace: "nowrap" }}>
                    {new Date(notification.createdAt).toLocaleString()}
                  </time>
                </div>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b", lineHeight: "1.5" }}>{notification.message}</p>
                {notification.canMarkReady && (
                  <button
                    disabled={busyOrder === notification.orderId}
                    onClick={() => confirmFoodReady(notification)}
                    style={{ marginTop: "12px", border: 0, borderRadius: "8px", padding: "9px 13px", background: "#15803d", color: "#fff", fontWeight: 700, cursor: "pointer" }}
                  >
                    {busyOrder === notification.orderId ? "Updating..." : "Confirm food is ready"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

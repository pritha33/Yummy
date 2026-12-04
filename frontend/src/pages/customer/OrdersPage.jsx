import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = () => axios.get(`${API}/orders/my`, {
      headers: {
        Authorization: `Bearer ${getAuthToken()}`
      }
    })
      .then(res => setOrders(res.data.orders))
      .catch(err => console.error("Could not load orders", err))
      .finally(() => setLoading(false));

    fetchOrders();
    const interval = setInterval(fetchOrders, 12000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <p>Loading orders...</p>;

  return (
    <main className="ym-page">

      <h1>My Orders</h1>

      {orders.length === 0 && (
        <p>You haven't placed any orders yet.</p>
      )}

      {orders.map(order => (
        <article className="ym-order-card" key={order._id}>

          <div>
            <h3>
              Order #{order._id.slice(-8).toUpperCase()}
            </h3>

            <p>
              {order.items.map(item =>
                `${item.name} × ${item.quantity}`
              ).join(", ")}
            </p>

            <b>Tk {order.total.toFixed(2)}</b>
          </div>

          <div>
            <p>Status: {order.status.replaceAll("_", " ")}</p>

            <Link to={`/orders/${order._id}`}>
              View Order & Track →
            </Link>
          </div>

        </article>
      ))}

    </main>
  );
}
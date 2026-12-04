import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const stages = [
  { id: "confirmed", name: "Order Confirmed" },
  { id: "preparing", name: "Kitchen Preparing" },
  { id: "ready_for_pickup", name: "Prepared & Boxed" },
  { id: "picked", name: "Picked by Rider" },
  { id: "in_transit", name: "On the Way" },
  { id: "delivered", name: "Delivered" }
];

const progress = {
  pending: -1,
  confirmed: 0,
  preparing: 1,
  ready_for_pickup: 2,
  picked: 3,
  in_transit: 4,
  delivered: 5,
  cancelled: -1
};

const statusMessages = {
  pending: "Your order is waiting for kitchen confirmation.",
  confirmed: "Your order is confirmed. The kitchen is preparing to start.",
  preparing: "The kitchen is preparing your food.",
  ready_for_pickup: "Your food is ready and waiting for rider pickup.",
  picked: "Your rider has picked up the order.",
  in_transit: "Your food is on the way!",
  delivered: "Your order has been delivered.",
  cancelled: "This order was cancelled."
};

export default function OrderTrackingPage() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);

  const fetchOrder = async () => {
    try {
      const res = await axios.get(
        `${API}/orders/${id}`,
        {
          headers: {
            Authorization: `Bearer ${getAuthToken()}`
          }
        }
      );

      setOrder(res.data.order);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    fetchOrder();

    const interval = setInterval(fetchOrder, 12000);

    return () => clearInterval(interval);
  }, [id]);

  if (!order) return <p>Loading order...</p>;

  const current = progress[order.status] ?? -1;

  return (
    <main className="ym-page">

      <Link to="/orders">← My Orders</Link>

      <h1>Track Your Order</h1>

      <section className="ym-arrival-banner">

        <div>
          <h2>{statusMessages[order.status] || "Your order is being processed."}</h2>

          <p>
            Order #{order._id.slice(-8).toUpperCase()}
          </p>
        </div>

        <div className="ym-cod-amount">
          <small>CASH ON DELIVERY</small>
          <b>Tk {order.total.toFixed(2)}</b>
        </div>

      </section>

      <section className="ym-tracking-card">

        <h2>Delivery Progress</h2>
        <p>Current stage: <strong>{order.status.replaceAll("_", " ")}</strong></p>

        <div className="ym-timeline">

          {stages.map((stage, index) => {

            const completed = current >= index;

            return (
              <div
                className={`ym-timeline-step ${completed ? "done" : ""}`}
                key={stage.id}
              >

                <div className="ym-timeline-dot">
                  {completed ? "✓" : index + 1}
                </div>

                <div className="ym-timeline-copy">
                  <h3>{stage.name}</h3>

                  {order.statusLog
                    ?.filter(log => log.status === stage.id)
                    .map((log, i) => (
                      <p key={i}>
                        {new Date(log.createdAt).toLocaleString()}
                        <br />
                        {log.note}
                      </p>
                    ))}
                </div>

              </div>
            );
          })}

        </div>

      </section>

      <section className="ym-tracking-card">

        <h2>Delivery Partner</h2>

        {order.deliveryPartner ? (
          <>
            <h3>{order.deliveryPartner.name}</h3>

            <p>
              Contact: {order.deliveryPartner.phone}
            </p>

            {order.deliveryPartner.phone && (
              <a
                className="ym-primary"
                href={`tel:${order.deliveryPartner.phone}`}
              >
                ☎ Call Delivery Partner
              </a>
            )}
          </>
        ) : (
          <p>Waiting for a delivery partner to accept your order.</p>
        )}

      </section>

      <section className="ym-tracking-card">
        <h2>Delivery Address</h2>

        <p>{order.shippingAddress.name}</p>
        <p>{order.shippingAddress?.address}</p>
        {order.shippingAddress?.area && <p>{order.shippingAddress.area}</p>}
        <p>{order.shippingAddress.phone}</p>
      </section>

      <section className="ym-tracking-card">
        <h2>Order Summary</h2>

        {order.items.map((item, i) => (
          <p key={i}>
            {item.quantity} × {item.name}
            {" — "}
            Tk {item.lineTotal.toFixed(2)}
          </p>
        ))}

        <hr />

        <p>Subtotal: Tk {order.subtotal.toFixed(2)}</p>
        <p>Delivery: Tk {order.deliveryFee.toFixed(2)}</p>

        <h3>COD Total: Tk {order.total.toFixed(2)}</h3>
      </section>

    </main>
  );
}
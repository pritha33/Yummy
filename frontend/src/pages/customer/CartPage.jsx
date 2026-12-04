import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../../context/CartContext";
import { resolveImageUrl } from "../../utils/imageUrl";
import { getAuthToken } from "../../utils/authStorage";
import { getDeliveryAddress } from "../../utils/deliveryAddress";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const DELIVERY_FEE = 60;

export default function CartPage({ user, onOrderPlaced }) {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  const [address, setAddress] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    street: getDeliveryAddress(user?.id),
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const total = subtotal + DELIVERY_FEE;

  const handleChange = (e) =>
    setAddress({ ...address, [e.target.name]: e.target.value });

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!items.length) return;

    const hasOutdatedItems = items.some(
      item => !/^[a-f\d]{24}$/i.test(String(item._id))
    );
    if (hasOutdatedItems) {
      setError("Your basket contains older menu items. Remove them and add them again from the current menu.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = getAuthToken();

      const response = await axios.post(
        `${API}/orders`,
        {
          items: items.map((item) => ({
            foodId: item._id,
            name: item.name,
            price: item.price,
            quantity: item.qty,
          })),

          shippingAddress: {
            name: address.name,
            phone: address.phone,
            address: address.street,
          },

          paymentMethod: "COD",
          subtotal,
          deliveryFee: DELIVERY_FEE,
          total,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      clearCart();
      onOrderPlaced?.();
      navigate(`/orders/${response.data.order._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Order could not be placed."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!items.length) {
    return (
      <main className="ym-page ym-empty-cart">
        <h1>Your basket is empty!</h1>
        <Link to="/menu" className="ym-primary">
          Explore Menu
        </Link>
      </main>
    );
  }

  return (
    <main className="ym-page">
      <h1>Your Shopping Basket</h1>

      <div className="ym-cart-layout">
        <section className="ym-cart-items">
          {items.map((item) => (
            <article className="ym-cart-item" key={item._id}>
              <Link to={`/food/${item._id}`} style={{ display: "block", flexShrink: 0 }}>
                <img src={resolveImageUrl(item.image)} alt={item.name} />
              </Link>

              <div className="ym-cart-item-copy">
                <h3><Link to={`/food/${item._id}`}>{item.name}</Link></h3>
                <b>Tk {item.price.toFixed(2)}</b>

                <div className="ym-qty">
                  <button
                    onClick={() => updateQuantity(item._id, item.qty - 1)}
                  >
                    −
                  </button>
                  {item.qty}
                  <button
                    onClick={() => updateQuantity(item._id, item.qty + 1)}
                  >
                    +
                  </button>
                </div>
              </div>

              <button onClick={() => removeItem(item._id)}>Remove</button>
            </article>
          ))}
        </section>

        <aside className="ym-checkout-card">
          <h2>Delivery Information</h2>

          <form onSubmit={placeOrder}>
            <input
              name="name"
              placeholder="Full Name"
              value={address.name}
              onChange={handleChange}
              required
            />
            <input
              name="phone"
              placeholder="Phone Number"
              value={address.phone}
              onChange={handleChange}
              required
            />
            <textarea
              name="street"
              placeholder="Complete Delivery Address"
              value={address.street}
              onChange={handleChange}
              required
            />
            <div className="ym-total-lines">
              <div>
                <span>Subtotal</span>
                <b>Tk {subtotal.toFixed(2)}</b>
              </div>
              <div>
                <span>Delivery Charge</span>
                <b>Tk {DELIVERY_FEE.toFixed(2)}</b>
              </div>
              <div className="ym-grand-total">
                <span>Cash on Delivery</span>
                <b>Tk {total.toFixed(2)}</b>
              </div>
            </div>

            <p className="ym-cod-note">
              💵 Pay cash when your food arrives.
            </p>

            {error && <p className="ym-error">{error}</p>}

            <button className="ym-primary ym-place-order" disabled={loading}>
              {loading ? "Placing Order..." : "Place COD Order"}
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}
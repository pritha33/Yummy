import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { getDeliveryAddress, saveDeliveryAddress } from "../utils/deliveryAddress";

export default function Header({ user, openAuth, logout, hasPlacedFirstOrder }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { count: cartCount } = useCart();
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [addressDraft, setAddressDraft] = useState("");
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressError, setAddressError] = useState("");
  
  const isAdmin = user?.role === "admin";
  const isDelivery = user?.role === "delivery";
  const homePath = isDelivery ? "/delivery/orders" : isAdmin ? "/admin/dashboard" : "/";

  useEffect(() => {
    const savedAddress = getDeliveryAddress(user?.id);
    setDeliveryAddress(savedAddress);
    setAddressDraft(savedAddress);
    setAddressModalOpen(false);
    setAddressError("");
  }, [user?.id]);

  const openAddressEditor = () => {
    if (user?.role !== "customer") {
      openAuth("customer", "login");
      return;
    }
    setAddressDraft(deliveryAddress);
    setAddressError("");
    setAddressModalOpen(true);
  };

  const handleAddressSubmit = (event) => {
    event.preventDefault();
    const newAddress = addressDraft.trim();
    if (!newAddress) {
      setAddressError("Enter your delivery address.");
      return;
    }
    saveDeliveryAddress(user.id, newAddress);
    setDeliveryAddress(newAddress);
    setAddressModalOpen(false);
  };

  return (
    <>
      {/* Top Announcement Bar */}
      {!isAdmin && !isDelivery && !(user?.role === "customer" && hasPlacedFirstOrder) && (
        <div style={{ backgroundColor: "#e8174b", color: "white", textAlign: "center", padding: "10px", fontSize: "13px", fontWeight: "500" }}>
          ✦ Welcome! Enjoy free delivery and an exclusive discount on your first order!
        </div>
      )}

      {/* Main Header */}
      <header style={{ 
        backgroundColor: "#ffffff", 
        borderBottom: "1px solid #e2e8f0", 
        position: "sticky", 
        top: 0, 
        zIndex: 100,
        display: "flex",
        justifyContent: "center",
        padding: "16px 0"
      }}>
        
        {/* Inner Container - Keeps everything perfectly aligned in the middle */}
        <div style={{ 
          width: "100%", 
          maxWidth: "1280px", 
          padding: "0 24px",
          display: "flex", 
          alignItems: "center", 
          justifyContent: "space-between",
          gap: "24px"
        }}>
          
          {/* Left: Logo */}
          <Link to={homePath} style={{ display: "flex", alignItems: "center", gap: "12px", textDecoration: "none", flexShrink: 0 }}>
            <span style={{ width: "40px", height: "40px", borderRadius: "8px", background: "#d84315", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", fontSize: "20px" }}>
              Y
            </span>
            <span style={{ display: "flex", flexDirection: "column" }}>
              <b style={{ fontSize: "18px", color: "#1e293b", lineHeight: 1.2 }}>{isAdmin ? "Yummy Portal" : "Yummy"}</b>
              <small style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>{isAdmin ? "Kitchen & Admin" : "Quick Eats & Cafe"}</small>
            </span>
          </Link>

          {/* Middle: Search & Location (Customer Only) */}
          {!isAdmin && !isDelivery && (
            <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1, maxWidth: "650px", margin: "0 20px" }}>
              
              <button
                onClick={openAddressEditor}
                style={{ display: "flex", alignItems: "center", gap: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "8px 16px", borderRadius: "30px", cursor: "pointer", color: "#475569", flexShrink: 0 }}
              >
                ⌖ <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
                  <small style={{ fontSize: "10px", fontWeight: "bold", color: "#94a3b8" }}>DELIVERING TO</small>
                  <b style={{ maxWidth: "150px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "13px" }}>
                    {deliveryAddress || "Set your address"}
                  </b>
                </span> ⌄
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px 16px", borderRadius: "30px", flex: 1 }}>
                <span style={{ color: "#94a3b8", fontSize: "18px" }}>⌕</span>
                <input
                  placeholder="Search dishes, beverages..."
                  style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontSize: "14px", color: "#1e293b" }}
                  onKeyDown={(e) => e.key === "Enter" && document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" })}
                />
              </div>
            </div>
          )}

          {/* Right: Nav Links & Actions */}
          <div style={{ display: "flex", alignItems: "center", gap: "24px", flexShrink: 0 }}>
            
            {/* Nav Links */}
            {!user && !isAdmin && !isDelivery && (
              <button onClick={() => openAuth("delivery", "signup")} style={{ background: "none", border: "none", fontWeight: "700", color: "#1e293b", cursor: "pointer", fontSize: "14px" }}>
                Deliver with Yummy
              </button>
            )}

            {/* Cart Button */}
            {!isAdmin && !isDelivery && (
              <button
                onClick={() => navigate("/cart")}
                style={{ display: "flex", alignItems: "center", gap: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "8px 16px", borderRadius: "30px", cursor: "pointer", fontWeight: "bold", color: "#1e293b" }}
              >
                🛒 <span>{cartCount}</span>
              </button>
            )}

            {/* Sign In / Profile */}
            {user ? (
              <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                {isDelivery && (
                  <button onClick={() => navigate(location.pathname === "/delivery/earnings" ? "/delivery/orders" : "/delivery/earnings")} style={{ background: "none", border: "none", fontWeight: "700", color: "#1e293b", cursor: "pointer", fontSize: "14px" }}>
                    {location.pathname === "/delivery/earnings" ? "Dashboard" : "Earnings"}
                  </button>
                )}
                {user.role === "customer" && (
                  <Link to="/orders" style={{ fontWeight: "700", color: "#1e293b", fontSize: "14px" }}>
                    My Orders
                  </Link>
                )}
                <div
                  onClick={() => navigate(isDelivery ? "/delivery/profile" : "/profile")}
                  style={{ background: "#d84315", color: "white", width: "40px", height: "40px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", cursor: "pointer", fontSize: "16px" }}
                >
                  {(user.name || "Y").charAt(0).toUpperCase()}
                </div>
                {isAdmin && (
                  <button onClick={logout} style={{ background: "none", border: "1px solid #e2e8f0", padding: "8px 16px", borderRadius: "8px", cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#1e293b" }}>
                    Logout
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={() => openAuth("customer", "login")}
                style={{ background: "#e8174b", color: "white", border: "none", padding: "10px 24px", borderRadius: "30px", fontWeight: "bold", cursor: "pointer", fontSize: "14px" }}
              >
                Sign In / Register
              </button>
            )}
          </div>

        </div>
      </header>

      {addressModalOpen && (
        <div
          role="presentation"
          onMouseDown={(event) => event.target === event.currentTarget && setAddressModalOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 1100, display: "grid", placeItems: "center", padding: "20px", background: "#11182788" }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delivery-address-title"
            style={{ position: "relative", width: "min(460px, 100%)", padding: "28px", borderRadius: "14px", background: "#fff", boxShadow: "0 20px 60px #10182744" }}
          >
            <button
              type="button"
              aria-label="Close address editor"
              onClick={() => setAddressModalOpen(false)}
              style={{ position: "absolute", top: "12px", right: "14px", border: 0, background: "transparent", fontSize: "24px", color: "#64748b" }}
            >
              ×
            </button>
            <h2 id="delivery-address-title" style={{ margin: "0 0 8px", fontSize: "21px", color: "#1e293b" }}>Delivery address</h2>
            <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: "13px" }}>Save the address you want to use for delivery.</p>
            <form onSubmit={handleAddressSubmit}>
              <label htmlFor="delivery-address-input" style={{ display: "block", marginBottom: "7px", fontSize: "13px", fontWeight: 700, color: "#334155" }}>
                Full address
              </label>
              <textarea
                id="delivery-address-input"
                autoFocus
                rows={3}
                maxLength={300}
                value={addressDraft}
                onChange={(event) => setAddressDraft(event.target.value)}
                placeholder="Street, building, apartment, or other directions"
                style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: "8px", resize: "vertical", font: "inherit" }}
              />
              {addressError && <p role="alert" style={{ margin: "7px 0 0", color: "#b91c1c", fontSize: "12px" }}>{addressError}</p>}
              <button type="submit" className="primary-btn" style={{ width: "100%", marginTop: "14px" }}>Save address</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
import { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AuthModal({
  open,
  onClose,
  initialRole = "customer",
  initialMode = "login",
  onAuthenticated,
  onModeChange,
}) {
  const [role, setRole] = useState(initialRole);
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    deliveryPin: "",
    vehicle: ""
  });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  // Reset state whenever the modal reopens or the caller changes role/mode
  useEffect(() => {
    setRole(initialRole);
    // ⭐ Admin can never land on signup/verify
    setMode(initialRole === "admin" ? "login" : initialMode);
    setMessage("");
    setCode("");
  }, [initialRole, initialMode, open]);

  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  if (!open) return null;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const notify = (msg, type = "info") => {
    setMessage(msg);
    setMessageType(type);
  };

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    notify("");

    try {
      // ⭐ ADMIN: fixed-login only
      if (role === "admin") {
        const { data } = await axios.post(`${API}/auth/admin-login`, {
          email: form.email,
          password: form.password,
        });
        notify(data.message || "Welcome, Admin!", "success");
        onAuthenticated(data, remember);
        return;
      }

      // SIGNUP (customer / delivery only)
      if (mode === "signup") {
        const registration = {
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role
        };
        if (role === "delivery") {
          registration.deliveryPin = form.deliveryPin;
          registration.vehicle = form.vehicle;
        }

        const { data } = await axios.post(`${API}/auth/register`, {
          ...registration
        });
        setMode("verify");
        setCode("");
        setForm((current) => ({ ...current, deliveryPin: "" }));
        notify(
          data.message || "We sent a verification code to your email.",
          "success"
        );
        return;
      }

      // VERIFY
      if (mode === "verify") {
        const { data } = await axios.post(`${API}/auth/verify-email`, {
          email: form.email,
          code,
        });
        setMode("login");
        onModeChange?.("login");
        setForm((f) => ({ ...f, password: "" }));
        setCode("");
        notify(
          data.message ||
            "Your account has been verified successfully. Please sign in.",
          "success"
        );
        return;
      }

      // NORMAL LOGIN (customer / delivery)
      const { data } = await axios.post(`${API}/auth/login`, {
        email: form.email,
        password: form.password,
        role,
      });
      notify(data.message || "Welcome back!", "success");
      onAuthenticated(data, remember);
    } catch (err) {
      notify(
        err.response?.data?.message ||
          err.message ||
          "Something went wrong. Please try again.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/auth/resend-code`, {
        email: form.email,
      });
      notify(data.message || "A new code has been sent.", "success");
    } catch (err) {
      notify(err.response?.data?.message || "Could not resend code.", "error");
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next) {
    // ⭐ Never allow admin to switch to signup
    if (role === "admin" && next === "signup") return;
    setMode(next);
    onModeChange?.(next);
    notify("");
    setCode("");
  }

  const showSocial = mode !== "verify" && role !== "admin";

  return (
    <div
      className="modal-backdrop"
      style={{ zIndex: 1000 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Yummy authentication"
      >
        <aside className="auth-promo">
          <div className="promo-brand">
            <span className="brand-mark">Y</span> Yummy
          </div>
          <div className="qr-card">
            <div className="fake-qr">
              ▦<b>＋</b>▦<br />
              ▦　▦　▦
            </div>
            <small>Scan with camera</small>
          </div>
          <h3>Unlock app-only perks & 40% OFF</h3>
          <p>First to accept delivers. Fresh food, happy moments.</p>
          <div className="store-pills">
            <span>▣ App Store</span>
            <span>▶ Google Play</span>
          </div>
        </aside>

        <div className="auth-content">
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
          <div className="eyebrow">
            ● {role === "admin"
              ? "STAFF ACCESS"
              : role === "delivery"
              ? "DELIVERY PARTNER ACCESS"
              : "CUSTOMER ACCESS"}
          </div>
          <h2>
            {role === "admin"
              ? "Kitchen / Admin Sign In"
              : mode === "signup"
              ? "Create your Yummy account"
              : mode === "verify"
              ? "Verify your email address"
              : "Welcome to Yummy!"}
          </h2>
          <p className="muted">
            {role === "admin"
              ? "Staff accounts are managed privately. Sign in with your assigned admin credentials."
              : mode === "signup"
              ? role === "delivery"
                ? "Create your delivery partner account with your head-office PIN and vehicle."
                : "Join Yummy and enjoy delicious food delivered to your door."
              : mode === "verify"
              ? `Enter the 6-digit code sent to ${form.email}.`
              : role === "delivery"
              ? "Sign in to continue as a delivery partner."
              : "Sign in to order your favorite meal with lightning delivery."}
          </p>

          {showSocial && (
            <>
              <button
                className="social-btn"
                onClick={() => notify("Google sign-in will be enabled after OAuth setup.")}
              >
                <b className="google-g">G</b> Continue with Google
              </button>
              <div className="social-row">
                <button
                  className="social-btn"
                  onClick={() => notify("Phone OTP will be enabled after an SMS provider is configured.")}
                >
                  ▯ Phone OTP
                </button>
                <button
                  className="social-btn"
                  onClick={() => notify("Apple sign-in requires Apple Developer credentials.")}
                >
                  ◉ Apple ID
                </button>
              </div>
              <div className="or-line">
                <span>or email & password</span>
              </div>
            </>
          )}

          <form onSubmit={submit} className="auth-form">
            {mode === "signup" && role !== "admin" && (
              <label>
                Full Name
                <input
                  name="name"
                  value={form.name}
                  onChange={update}
                  placeholder="Your full name"
                  required
                />
              </label>
            )}

            {mode !== "verify" && (
              <label>
                Email Address
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={update}
                  placeholder="name@example.com"
                  required
                />
              </label>
            )}

            {mode === "signup" && role !== "admin" && (
              <label>
                Phone Number
                <input
                  name="phone"
                  value={form.phone}
                  onChange={update}
                  placeholder="+880 1XXXXXXXXX"
                  required
                />
              </label>
            )}

            {mode === "signup" && role === "delivery" && (
              <>
                <label>
                  Rider PIN
                  <input
                    type="password"
                    name="deliveryPin"
                    value={form.deliveryPin}
                    onChange={update}
                    placeholder="Private PIN provided by the head office"
                    autoComplete="new-password"
                    required
                  />
                </label>
                <label>
                  Delivery Vehicle
                  <select
                    name="vehicle"
                    value={form.vehicle}
                    onChange={update}
                    required
                  >
                    <option value="">Select your vehicle</option>
                    <option value="Motorcycle">Motorcycle</option>
                    <option value="Scooter">Scooter</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="Car">Car</option>
                  </select>
                </label>
              </>
            )}

            {mode === "verify" && (
              <label>
                Email verification code
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength="6"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit code"
                  required
                />
              </label>
            )}

            {mode !== "verify" && (
              <label>
                Password
                <div className="password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={update}
                    placeholder="Enter your password"
                    minLength="8"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </label>
            )}

            {mode === "login" && role !== "admin" && (
              <div className="form-options">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />{" "}
                  Keep me signed in
                </label>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => notify("Password reset can be added with an email reset link.")}
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button className="primary-btn submit-btn" disabled={busy}>
              {busy
                ? "Please wait…"
                : role === "admin"
                ? "Sign In as Admin →"
                : mode === "signup"
                ? "Create Account →"
                : mode === "verify"
                ? "Verify Email →"
                : "Log In to Yummy →"}
            </button>
          </form>

          {message && (
            <p className={`auth-message ${messageType}`} role="status">
              {message}
            </p>
          )}

          {mode === "verify" ? (
            <div className="verify-actions">
              <button
                className="text-button"
                type="button"
                disabled={busy}
                onClick={resendCode}
              >
                Resend verification code
              </button>
              <button
                className="text-button"
                type="button"
                onClick={() => switchMode("signup")}
              >
                Change details
              </button>
            </div>
          ) : role !== "admin" ? (
            <button
              className="switch-mode"
              onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login"
                ? "New here? Create a free account"
                : "Already have an account? Sign in"}
            </button>
          ) : null}

          <p className="legal">
            By proceeding, you agree to Yummy's{" "}
            <a href="#terms">Terms of Service</a> &{" "}
            <a href="#privacy">Privacy Policy</a>.
          </p>
        </div>
      </section>
    </div>
  );
}
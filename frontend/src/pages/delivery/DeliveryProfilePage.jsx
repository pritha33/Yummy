import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const token = getAuthToken;
const vehicles = ["Motorcycle", "Scooter", "Bicycle", "Car"];

export default function DeliveryProfilePage({ user, onUserUpdated, logout }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    vehicle: user?.vehicle || ""
  });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [code, setCode] = useState("");
  const [emailPending, setEmailPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const headers = { Authorization: `Bearer ${token()}` };

  const saveProfile = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data } = await axios.patch(`${API}/auth/profile`, {
        ...form,
        currentPassword,
        newPassword: newPassword || undefined
      }, { headers });
      onUserUpdated(data);
      setCurrentPassword("");
      setNewPassword("");
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update your profile.");
    } finally {
      setBusy(false);
    }
  };

  const requestEmailChange = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data } = await axios.post(`${API}/auth/profile/email/request`, {
        email: newEmail,
        currentPassword: emailPassword
      }, { headers });
      setEmailPending(true);
      setEmailPassword("");
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not start email change.");
    } finally {
      setBusy(false);
    }
  };

  const verifyEmailChange = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data } = await axios.post(`${API}/auth/profile/email/verify`, { code }, { headers });
      onUserUpdated(data);
      setNewEmail("");
      setCode("");
      setEmailPending(false);
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not verify the new email.");
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "11px 12px",
    border: "1px solid #dbe2ea",
    borderRadius: "8px",
    marginTop: "6px",
    background: "#fff"
  };
  const fieldStyle = { display: "block", color: "#475569", fontSize: "13px", fontWeight: 700 };

  return (
    <main style={{ width: "min(850px, 94%)", margin: "32px auto 55px", color: "#1e293b" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "20px" }}>
        <div><span style={{ color: "#d84315", fontSize: "12px", fontWeight: 800, letterSpacing: "1px" }}>RIDER ACCOUNT</span><h1 style={{ margin: "5px 0" }}>Your profile</h1></div>
        <Link to="/delivery/orders" style={{ color: "#b91c1c", fontWeight: 700 }}>← Rider home</Link>
      </div>

      {message && <p role="status" style={{ padding: "12px", background: "#dcfce7", color: "#166534", borderRadius: "8px" }}>{message}</p>}
      {error && <p role="alert" style={{ padding: "12px", background: "#fee2e2", color: "#b91c1c", borderRadius: "8px" }}>{error}</p>}

      <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "24px", marginBottom: "18px" }}>
        <h2 style={{ marginTop: 0 }}>Personal details</h2>
        <form onSubmit={saveProfile} style={{ display: "grid", gap: "16px" }}>
          <label style={fieldStyle}>Full name<input required maxLength={80} style={inputStyle} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
          <label style={fieldStyle}>Phone number<input required style={inputStyle} value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label>
          <label style={fieldStyle}>Delivery vehicle
            <select required style={inputStyle} value={form.vehicle} onChange={event => setForm({ ...form, vehicle: event.target.value })}>
              <option value="">Select a vehicle</option>
              {vehicles.map(vehicle => <option key={vehicle}>{vehicle}</option>)}
            </select>
          </label>
          <label style={fieldStyle}>New password <small style={{ fontWeight: 400 }}>(leave blank to keep your current password)</small>
            <input type="password" minLength={8} autoComplete="new-password" style={inputStyle} value={newPassword} onChange={event => setNewPassword(event.target.value)} />
          </label>
          <label style={fieldStyle}>Current password <small style={{ fontWeight: 400 }}>(required to save changes)</small>
            <input type="password" required autoComplete="current-password" style={inputStyle} value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
          </label>
          <button disabled={busy} style={{ border: 0, borderRadius: "8px", padding: "12px 16px", background: "#d84315", color: "#fff", fontWeight: 800 }}>
            {busy ? "Saving..." : "Save profile"}
          </button>
        </form>
      </section>

      <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "24px", marginBottom: "18px" }}>
        <h2 style={{ marginTop: 0 }}>Email address</h2>
        <p style={{ color: "#64748b", marginTop: 0 }}>Current email: <strong style={{ color: "#1e293b" }}>{user?.email}</strong></p>
        {!emailPending ? (
          <form onSubmit={requestEmailChange} style={{ display: "grid", gap: "14px" }}>
            <label style={fieldStyle}>New email address<input required type="email" style={inputStyle} value={newEmail} onChange={event => setNewEmail(event.target.value)} /></label>
            <label style={fieldStyle}>Current password<input required type="password" autoComplete="current-password" style={inputStyle} value={emailPassword} onChange={event => setEmailPassword(event.target.value)} /></label>
            <button disabled={busy} style={{ justifySelf: "start", border: 0, borderRadius: "8px", padding: "11px 15px", background: "#334155", color: "#fff", fontWeight: 700 }}>
              {busy ? "Sending..." : "Send verification code"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyEmailChange} style={{ display: "grid", gap: "14px" }}>
            <p>A verification code was sent to <strong>{newEmail}</strong>. Your current email stays active until verification succeeds.</p>
            <label style={fieldStyle}>6-digit verification code<input required inputMode="numeric" maxLength={6} style={inputStyle} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} /></label>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button disabled={busy} style={{ border: 0, borderRadius: "8px", padding: "11px 15px", background: "#15803d", color: "#fff", fontWeight: 700 }}>
                {busy ? "Verifying..." : "Verify and update email"}
              </button>
              <button type="button" disabled={busy} onClick={() => { setEmailPending(false); setCode(""); }} style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "11px 15px", background: "#fff", color: "#334155", fontWeight: 700 }}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <button onClick={logout} style={{ border: "1px solid #fecdd3", borderRadius: "8px", padding: "10px 15px", background: "#fff1f2", color: "#be123c", fontWeight: 700 }}>Sign out</button>
    </main>
  );
}

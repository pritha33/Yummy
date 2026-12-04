import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AddStaffPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Use individual states for guaranteed binding
  const [name, setName] = useState("");
  const [role, setRole] = useState("Chef");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [shift, setShift] = useState("Morning");
  const [status, setStatus] = useState("Active");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const token = getAuthToken();
      
      // Post request to backend
      await axios.post(
        `${API}/staff`,
        { name, role, email, phone, shift, status },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Staff member added successfully!");
      navigate("/admin/staff");
      
    } catch (err) {
      console.error("Backend error:", err);
      setErrorMsg(
        err.response?.data?.message || 
        "Failed to add staff. Check backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div>
        <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Add Staff Member</h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Fill in the details to add a new member to the team.</p>
      </div>

      <div style={{ backgroundColor: "white", padding: "32px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* Row 1 */}
          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rakib Hasan" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }}>
                <option>Chef</option>
                <option>Delivery</option>
                <option>Cashier</option>
                <option>Admin</option>
              </select>
            </div>
          </div>

          {/* Row 2 */}
          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Email Address</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="staff@yummy.com" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Phone Number</label>
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }} />
            </div>
          </div>

          {/* Row 3 */}
          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Shift</label>
              <select value={shift} onChange={(e) => setShift(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }}>
                <option>Morning</option>
                <option>Evening</option>
                <option>Night</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Initial Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }}>
                <option>Active</option>
                <option>Offline</option>
              </select>
            </div>
          </div>

          {errorMsg && <p style={{ color: "red", fontSize: "13px", margin: 0 }}>{errorMsg}</p>}

          <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
            <button type="button" onClick={() => navigate("/admin/staff")} style={{ flex: 1, padding: "14px", backgroundColor: "#f1f5f9", color: "#475569", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}>Cancel</button>
            <button type="submit" disabled={loading} style={{ flex: 2, padding: "14px", backgroundColor: "#d84315", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}>{loading ? "Saving..." : "Save Staff Member"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
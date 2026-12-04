import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STAFF_ROLES = ["Chef", "Delivery", "Cashier", "Admin"];
const SHIFTS = ["Morning", "Evening", "Night"];

function authConfig() {
  return { headers: { Authorization: `Bearer ${getAuthToken()}` } };
}

export default function AdminStaffPage() {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyStaff, setBusyStaff] = useState("");
  const [error, setError] = useState("");
  const [editingStaff, setEditingStaff] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const navigate = useNavigate();

  const fetchStaff = async () => {
    try {
      const { data } = await axios.get(`${API}/staff`, authConfig());
      setStaffList(data.staff || []);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load staff members.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const startEditing = (staff) => {
    setEditingStaff(staff);
    setEditForm({
      name: staff.name || "",
      role: staff.role || STAFF_ROLES[0],
      email: staff.email || "",
      phone: staff.phone || "",
      shift: staff.shift || SHIFTS[0],
      status: staff.status || "Active"
    });
    setError("");
  };

  const saveStaff = async (event) => {
    event.preventDefault();
    if (!editingStaff || !editForm) return;

    setBusyStaff(editingStaff._id);
    setError("");
    try {
      const { data } = await axios.put(
        `${API}/staff/${editingStaff._id}`,
        editForm,
        authConfig()
      );
      setStaffList(current => current.map(staff => staff._id === data.staff._id ? data.staff : staff));
      setEditingStaff(null);
      setEditForm(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this staff member.");
    } finally {
      setBusyStaff("");
    }
  };

  const deleteStaff = async (staff) => {
    if (!window.confirm(`Delete ${staff.name} from the staff list?`)) return;

    setBusyStaff(staff._id);
    setError("");
    try {
      await axios.delete(`${API}/staff/${staff._id}`, authConfig());
      setStaffList(current => current.filter(item => item._id !== staff._id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete this staff member.");
    } finally {
      setBusyStaff("");
    }
  };

  const roles = ["All", ...new Set([...STAFF_ROLES, ...staffList.map(staff => staff.role)])];
  const filteredStaff = staffList.filter(staff => {
    const matchesRole = filter === "All" || staff.role === filter;
    const searchableText = `${staff.name} ${staff.email} ${staff.phone}`.toLowerCase();
    return matchesRole && searchableText.includes(search.trim().toLowerCase());
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "16px", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Staff Management</h1>
          <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Manage staff records, roles, and shift availability.</p>
        </div>
        <button
          onClick={() => navigate("/admin/add-staff")}
          style={{ backgroundColor: "#d84315", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}
        >
          + Add Staff Member
        </button>
      </div>

      {error && <div role="alert" style={{ color: "#b91c1c", backgroundColor: "#fef2f2", padding: "12px 16px", borderRadius: "8px" }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase" }}>Total Staff</p>
          <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "#1e293b" }}>{staffList.length}</h3>
        </div>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase" }}>On Shift</p>
          <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "#16a34a" }}>{staffList.filter(staff => staff.status === "Active").length}</h3>
        </div>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase" }}>Off Duty</p>
          <h3 style={{ margin: "8px 0 0 0", fontSize: "28px", fontWeight: "900", color: "#94a3b8" }}>{staffList.filter(staff => staff.status === "Offline").length}</h3>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {roles.map(role => (
            <button
              key={role}
              onClick={() => setFilter(role)}
              style={{
                padding: "8px 16px", borderRadius: "20px", border: `1px solid ${filter === role ? "#d84315" : "#e2e8f0"}`,
                fontSize: "13px", fontWeight: "bold", cursor: "pointer",
                backgroundColor: filter === role ? "#d84315" : "white",
                color: filter === role ? "white" : "#64748b"
              }}
            >
              {role} ({role === "All" ? staffList.length : staffList.filter(staff => staff.role === role).length})
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search name, email, or phone..."
          aria-label="Search staff"
          style={{ padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "8px", minWidth: "240px" }}
        />
      </div>

      <div style={{ backgroundColor: "white", borderRadius: "16px", border: "1px solid #e2e8f0", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
          <thead style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: "11px", textTransform: "uppercase", fontWeight: "bold" }}>
            <tr>
              <th style={{ padding: "16px 24px" }}>Name</th>
              <th style={{ padding: "16px 24px" }}>Role</th>
              <th style={{ padding: "16px 24px" }}>Contact</th>
              <th style={{ padding: "16px 24px" }}>Shift</th>
              <th style={{ padding: "16px 24px" }}>Status</th>
              <th style={{ padding: "16px 24px", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody style={{ color: "#334155" }}>
            {loading ? (
              <tr><td colSpan="6" style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>Loading staff...</td></tr>
            ) : filteredStaff.length === 0 ? (
              <tr><td colSpan="6" style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
                {staffList.length ? "No staff match your search or filter." : "No staff members yet. Add one to get started."}
              </td></tr>
            ) : filteredStaff.map(staff => (
              <tr key={staff._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "16px 24px", fontWeight: "600", color: "#1e293b" }}>{staff.name}</td>
                <td style={{ padding: "16px 24px" }}>
                  <span style={{ backgroundColor: "#f1f5f9", color: "#475569", padding: "4px 8px", borderRadius: "4px", fontSize: "12px", fontWeight: "bold" }}>{staff.role}</span>
                </td>
                <td style={{ padding: "16px 24px" }}>
                  <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>{staff.email}</p>
                  <p style={{ margin: 0, fontSize: "13px", fontWeight: "600", color: "#1e293b" }}>{staff.phone}</p>
                </td>
                <td style={{ padding: "16px 24px", fontSize: "13px", color: "#64748b", fontWeight: "600" }}>{staff.shift} Shift</td>
                <td style={{ padding: "16px 24px" }}>
                  <span style={{ backgroundColor: staff.status === "Active" ? "#f0fdf4" : "#f1f5f9", color: staff.status === "Active" ? "#15803d" : "#64748b", padding: "4px 10px", borderRadius: "20px", fontSize: "12px", fontWeight: "bold" }}>{staff.status}</span>
                </td>
                <td style={{ padding: "16px 24px", textAlign: "right", whiteSpace: "nowrap" }}>
                  <button
                    onClick={() => startEditing(staff)}
                    disabled={Boolean(busyStaff)}
                    style={{ background: "none", border: "none", color: "#2563eb", fontWeight: "bold", cursor: "pointer", marginRight: "12px" }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteStaff(staff)}
                    disabled={Boolean(busyStaff)}
                    style={{ background: "none", border: "none", color: "#dc2626", fontWeight: "bold", cursor: "pointer" }}
                  >
                    {busyStaff === staff._id ? "Saving..." : "Delete"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingStaff && editForm && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15, 23, 42, 0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <form onSubmit={saveStaff} role="dialog" aria-modal="true" aria-labelledby="edit-staff-title" style={{ width: "100%", maxWidth: "560px", background: "white", padding: "24px", borderRadius: "16px", display: "flex", flexDirection: "column", gap: "16px", maxHeight: "90vh", overflowY: "auto" }}>
            <div>
              <h2 id="edit-staff-title" style={{ margin: "0 0 4px", color: "#1e293b" }}>Edit Staff Member</h2>
              <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>Update this staff member's details.</p>
            </div>
            {error && <p role="alert" style={{ margin: 0, color: "#b91c1c", fontSize: "13px" }}>{error}</p>}
            {[
              { key: "name", label: "Full Name", type: "text" },
              { key: "email", label: "Email Address", type: "email" },
              { key: "phone", label: "Phone Number", type: "tel" }
            ].map(field => (
              <label key={field.key} style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                {field.label}
                <input
                  required
                  type={field.type}
                  value={editForm[field.key]}
                  onChange={event => setEditForm(current => ({ ...current, [field.key]: event.target.value }))}
                  style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}
                />
              </label>
            ))}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Role
                <select value={editForm.role} onChange={event => setEditForm(current => ({ ...current, role: event.target.value }))} style={{ padding: "11px 8px", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
                  {STAFF_ROLES.map(role => <option key={role}>{role}</option>)}
                </select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Shift
                <select value={editForm.shift} onChange={event => setEditForm(current => ({ ...current, shift: event.target.value }))} style={{ padding: "11px 8px", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
                  {SHIFTS.map(shift => <option key={shift}>{shift}</option>)}
                </select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Status
                <select value={editForm.status} onChange={event => setEditForm(current => ({ ...current, status: event.target.value }))} style={{ padding: "11px 8px", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
                  <option>Active</option>
                  <option>Offline</option>
                </select>
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "4px" }}>
              <button type="button" onClick={() => { setEditingStaff(null); setEditForm(null); }} style={{ padding: "10px 16px", border: "none", borderRadius: "8px", background: "#f1f5f9", color: "#475569", fontWeight: "bold", cursor: "pointer" }}>Cancel</button>
              <button type="submit" disabled={Boolean(busyStaff)} style={{ padding: "10px 16px", border: "none", borderRadius: "8px", background: "#d84315", color: "white", fontWeight: "bold", cursor: busyStaff ? "wait" : "pointer" }}>
                {busyStaff ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

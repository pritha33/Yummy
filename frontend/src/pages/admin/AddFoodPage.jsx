import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AddFoodPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Burgers",
    price: "",
    oldPrice: "",
    prepTime: "15-20",
    available: true
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!imageFile) {
      setError("Please select a food image from your device.");
      return;
    }

    setLoading(true);
    try {
      const token = getAuthToken();
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key !== "oldPrice" || value !== "") {
          formData.append(key, value);
        }
      });
      formData.append("image", imageFile);

      await axios.post(`${API}/orders/foods`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      alert("Food item added successfully!");
      navigate("/admin/menu");
    } catch (err) {
      setError(err.response?.data?.message || "Error adding food: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    setError("");

    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Only JPG, PNG, WEBP, and GIF images are allowed.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      
      <div>
        <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Add New Food Item</h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Fill in the details to add a new dish to the customer menu.</p>
      </div>

      <div style={{ backgroundColor: "white", padding: "32px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Food Name</label>
              <input required name="name" value={form.name} onChange={handleChange} placeholder="e.g. Classic Beef Burger" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Category</label>
              <select name="category" value={form.category} onChange={handleChange} style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }}>
                <option>Burgers</option>
                <option>Pizza</option>
                <option>Chicken</option>
                <option>Drinks</option>
                <option>Desserts</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Description</label>
            <textarea required name="description" value={form.description} onChange={handleChange} placeholder="Juicy beef, fresh lettuce..." rows="3" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box", resize: "vertical" }} />
          </div>

          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Price (Tk)</label>
              <input required type="number" name="price" value={form.price} onChange={handleChange} placeholder="280" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Prep Time (mins)</label>
              <input required name="prepTime" value={form.prepTime} onChange={handleChange} placeholder="12-15" style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box" }} />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#475569", marginBottom: "6px" }}>Food Image</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageChange}
              style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", outline: "none", boxSizing: "border-box", backgroundColor: "white" }}
            />
            <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: "12px" }}>JPG, PNG, WEBP or GIF. Maximum 5 MB.</p>
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Food preview"
                style={{ width: "100%", height: "220px", objectFit: "cover", borderRadius: "12px", marginTop: "12px", border: "1px solid #e2e8f0" }}
              />
            )}
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", marginTop: "8px" }}>
            <input type="checkbox" name="available" checked={form.available} onChange={handleChange} style={{ width: "18px", height: "18px" }} />
            <span style={{ fontSize: "14px", fontWeight: "600", color: "#1e293b" }}>Item is immediately available in stock</span>
          </label>

          {error && (
            <p style={{ margin: 0, padding: "10px 12px", borderRadius: "8px", backgroundColor: "#fee2e2", color: "#b91c1c", fontSize: "13px" }}>{error}</p>
          )}

          <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
            <button type="button" onClick={() => navigate("/admin/menu")} style={{ flex: 1, padding: "14px", backgroundColor: "#f1f5f9", color: "#475569", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}>
              Cancel
            </button>
            <button type="submit" disabled={loading} style={{ flex: 2, padding: "14px", backgroundColor: "#d84315", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}>
              {loading ? "Saving..." : "Save Food Item"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
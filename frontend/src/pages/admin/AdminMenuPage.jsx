import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";
import { resolveImageUrl } from "../../utils/imageUrl";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminMenuPage() {
  const [foods, setFoods] = useState([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busyFood, setBusyFood] = useState("");
  const [error, setError] = useState("");
  const [editingFood, setEditingFood] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editImage, setEditImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [openActionsId, setOpenActionsId] = useState("");
  const navigate = useNavigate(); // ⭐ Properly placed hook

  // Fetch foods from backend
  const fetchFoods = async () => {
    try {
      const { data } = await axios.get(`${API}/orders/foods`);
      setFoods(data.foods || []);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load menu items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoods();
  }, []);

  const handleToggleAvailability = async (id, currentStatus) => {
    setBusyFood(id);
    setError("");
    try {
      const { data } = await axios.put(
        `${API}/orders/foods/${id}`,
        { available: !currentStatus },
        { headers: { Authorization: `Bearer ${getAuthToken()}` } }
      );
      setFoods(current => current.map(food => food._id === id ? data.food : food));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update food availability.");
    } finally {
      setBusyFood("");
    }
  };

  const startEditing = (food) => {
    setEditingFood(food);
    setEditForm({
      name: food.name || "",
      description: food.description || "",
      category: food.category || "",
      price: String(food.price ?? ""),
      oldPrice: food.oldPrice ? String(food.oldPrice) : "",
      prepTime: food.prepTime || "",
      available: Boolean(food.available)
    });
    setEditImage(null);
    setImagePreview(resolveImageUrl(food.image));
    setOpenActionsId("");
    setError("");
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Only JPG, PNG, WEBP, and GIF images are allowed.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setError("");
    if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    setEditImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const closeEditor = () => {
    if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    setEditingFood(null);
    setEditForm(null);
    setEditImage(null);
    setImagePreview("");
    setError("");
  };

  const saveFood = async (event) => {
    event.preventDefault();
    if (!editingFood || !editForm) return;

    setBusyFood(editingFood._id);
    setError("");
    try {
      let payload = editForm;
      const headers = { Authorization: `Bearer ${getAuthToken()}` };
      if (editImage) {
        payload = new FormData();
        Object.entries(editForm).forEach(([key, value]) => payload.append(key, value));
        payload.append("image", editImage);
        headers["Content-Type"] = "multipart/form-data";
      }

      const { data } = await axios.put(`${API}/orders/foods/${editingFood._id}`, payload, { headers });
      setFoods(current => current.map(food => food._id === editingFood._id ? data.food : food));
      closeEditor();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save food changes.");
    } finally {
      setBusyFood("");
    }
  };

  const deleteFood = async (food) => {
    if (!window.confirm(`Delete "${food.name}" from the menu?`)) return;

    setBusyFood(food._id);
    setError("");
    setOpenActionsId("");
    try {
      await axios.delete(`${API}/orders/foods/${food._id}`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setFoods(current => current.filter(item => item._id !== food._id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete this food item.");
    } finally {
      setBusyFood("");
    }
  };

  // Filter foods based on search and category
  const filteredFoods = foods.filter(food => {
    const matchesCategory = activeCategory === "All" || food.category === activeCategory;
    const matchesSearch = food.name.toLowerCase().includes(search.toLowerCase()) || 
                          food.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Get unique categories for the filter pills
  const categories = ["All", ...new Set(foods.map(f => f.category))];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ color: "#d84315", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", margin: "0 0 4px 0", letterSpacing: "1px" }}>Menu Operations</p>
          <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Manage Foods</h1>
          <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Update food availability, pricing and customer menu details.</p>
        </div>
        {/* ⭐ Added onClick to Add Food Button */}
        <button 
          onClick={() => navigate("/admin/add-food")}
          style={{ backgroundColor: "#d84315", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
        >
          + Add Food
        </button>
      </div>

      {error && <div role="alert" style={{ color: "#b91c1c", backgroundColor: "#fef2f2", padding: "12px 16px", borderRadius: "8px" }}>{error}</div>}

      {/* KPI Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0", textAlign: "center" }}>
          <h2 style={{ margin: 0, fontSize: "28px", fontWeight: "900", color: "#1e293b" }}>{foods.length}</h2>
          <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1px" }}>Total Dishes</p>
        </div>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0", textAlign: "center" }}>
          <h2 style={{ margin: 0, fontSize: "28px", fontWeight: "900", color: "#16a34a" }}>{foods.filter(f => f.available).length}</h2>
          <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1px" }}>Live Active</p>
        </div>
        <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0", textAlign: "center" }}>
          <h2 style={{ margin: 0, fontSize: "28px", fontWeight: "900", color: "#dc2626" }}>{foods.filter(f => !f.available).length}</h2>
          <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "11px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "1px" }}>Sold Out</p>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ position: "relative", backgroundColor: "white", borderRadius: "12px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", padding: "0 16px" }}>
        <span style={{ color: "#94a3b8", fontSize: "18px", marginRight: "12px" }}>⌕</span>
        <input 
          type="text" 
          placeholder="Search burger, pasta, drinks..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, padding: "16px 0", border: "none", outline: "none", fontSize: "14px", color: "#1e293b" }}
        />
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              border: "none",
              fontSize: "13px",
              fontWeight: "bold",
              cursor: "pointer",
              transition: "all 0.2s",
              backgroundColor: activeCategory === cat ? "#d84315" : "white",
              color: activeCategory === cat ? "white" : "#64748b",
              border: activeCategory === cat ? "1px solid #d84315" : "1px solid #e2e8f0"
            }}
          >
            {cat} ({cat === "All" ? foods.length : foods.filter(f => f.category === cat).length})
          </button>
        ))}
      </div>

      {/* Food List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {loading ? (
          <div role="status" style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>Loading menu items...</div>
        ) : filteredFoods.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
            {foods.length ? "No foods found matching your search." : "No menu items are available yet."}
          </div>
        ) : (
          filteredFoods.map((food) => (
            <div key={food._id} style={{ backgroundColor: "white", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "20px", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              
              {/* Image */}
              <img 
                src={resolveImageUrl(food.image)} 
                alt={food.name} 
                style={{ width: "100px", height: "100px", borderRadius: "12px", objectFit: "cover", backgroundColor: "#f1f5f9" }} 
              />
              
              {/* Details */}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  {/* Tag logic based on availability and category */}
                  {!food.available ? (
                    <span style={{ backgroundColor: "#dc2626", color: "white", fontSize: "10px", fontWeight: "bold", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase" }}>Sold Out (86'd)</span>
                  ) : food.category === "Pizza" ? (
                    <span style={{ backgroundColor: "#b45309", color: "white", fontSize: "10px", fontWeight: "bold", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase" }}>Woodfired</span>
                  ) : food.category === "Chicken" ? (
                    <span style={{ backgroundColor: "#d97706", color: "white", fontSize: "10px", fontWeight: "bold", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase" }}>Popular</span>
                  ) : (
                    <span style={{ backgroundColor: "#b91c1c", color: "white", fontSize: "10px", fontWeight: "bold", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase" }}>Best Seller</span>
                  )}
                  <span style={{ color: "#64748b", fontSize: "12px", fontWeight: "600" }}>{food.category}</span>
                </div>
                
                <h3 style={{ margin: "0 0 4px 0", fontSize: "18px", fontWeight: "bold", color: "#1e293b" }}>{food.name}</h3>
                <p style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#64748b" }}>{food.description}</p>
                
                <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                  <span style={{ fontSize: "16px", fontWeight: "900", color: "#1e293b" }}>Tk {food.price}</span>
                  <span style={{ fontSize: "12px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "4px" }}>
                    🕒 {food.prepTime || "12-15"} mins
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "bold", color: food.available ? "#b45309" : "#94a3b8", backgroundColor: food.available ? "#fef3c7" : "#f1f5f9", padding: "4px 10px", borderRadius: "16px" }}>
                    {food.available ? "In Stock" : "Out of Stock"}
                  </span>
                  
                  {/* ⭐ Toggle Switch with onClick */}
                  <div 
                    role="switch"
                    aria-label={`Set ${food.name} ${food.available ? "out of stock" : "in stock"}`}
                    aria-checked={food.available}
                    onClick={() => handleToggleAvailability(food._id, food.available)}
                    style={{ 
                      width: "36px", height: "20px", borderRadius: "20px", 
                      backgroundColor: food.available ? "#d84315" : "#cbd5e1", 
                      padding: "2px", cursor: busyFood === food._id ? "wait" : "pointer", display: "flex", alignItems: "center",
                      justifyContent: food.available ? "flex-end" : "flex-start", transition: "all 0.2s"
                    }}
                    onKeyDown={event => {
                      if ((event.key === "Enter" || event.key === " ") && !busyFood) {
                        event.preventDefault();
                        handleToggleAvailability(food._id, food.available);
                      }
                    }}
                    tabIndex={0}
                  >
                    <div style={{ width: "16px", height: "16px", backgroundColor: "white", borderRadius: "50%", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }}></div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px", borderLeft: "1px solid #e2e8f0", paddingLeft: "16px" }}>
                  <button
                    type="button"
                    aria-label={`Edit ${food.name}`}
                    onClick={() => startEditing(food)}
                    disabled={Boolean(busyFood)}
                    style={{ background: "none", border: "none", fontSize: "18px", color: "#2563eb", cursor: "pointer" }}
                  >
                    ✎
                  </button>
                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      aria-label={`More actions for ${food.name}`}
                      aria-expanded={openActionsId === food._id}
                      onClick={() => setOpenActionsId(current => current === food._id ? "" : food._id)}
                      disabled={Boolean(busyFood)}
                      style={{ background: "none", border: "none", fontSize: "18px", color: "#64748b", cursor: "pointer" }}
                    >
                      ⋯
                    </button>
                    {openActionsId === food._id && (
                      <div style={{ position: "absolute", right: 0, top: "100%", zIndex: 5, minWidth: "130px", background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", boxShadow: "0 8px 20px rgba(15,23,42,0.12)", padding: "6px" }}>
                        <button type="button" onClick={() => startEditing(food)} style={{ width: "100%", padding: "8px", textAlign: "left", border: "none", background: "white", color: "#334155", cursor: "pointer" }}>Edit details</button>
                        <button type="button" onClick={() => deleteFood(food)} style={{ width: "100%", padding: "8px", textAlign: "left", border: "none", background: "white", color: "#dc2626", cursor: "pointer" }}>Delete food</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          ))
        )}
      </div>

      {editingFood && editForm && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15, 23, 42, 0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <form onSubmit={saveFood} role="dialog" aria-modal="true" aria-labelledby="edit-food-title" style={{ width: "100%", maxWidth: "640px", background: "white", padding: "24px", borderRadius: "16px", display: "flex", flexDirection: "column", gap: "16px", maxHeight: "90vh", overflowY: "auto" }}>
            <div>
              <h2 id="edit-food-title" style={{ margin: "0 0 4px", color: "#1e293b" }}>Edit Food Item</h2>
              <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>Changes are saved to the customer menu.</p>
            </div>
            {error && <p role="alert" style={{ margin: 0, color: "#b91c1c", fontSize: "13px" }}>{error}</p>}

            <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
              Food name
              <input required value={editForm.name} onChange={event => setEditForm(current => ({ ...current, name: event.target.value }))} style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px" }} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
              Description
              <textarea required rows="3" value={editForm.description} onChange={event => setEditForm(current => ({ ...current, description: event.target.value }))} style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", resize: "vertical" }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px" }}>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Category
                <input required value={editForm.category} onChange={event => setEditForm(current => ({ ...current, category: event.target.value }))} style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Preparation time
                <input required value={editForm.prepTime} onChange={event => setEditForm(current => ({ ...current, prepTime: event.target.value }))} placeholder="15-20" style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Price (Tk)
                <input required type="number" min="0" step="1" value={editForm.price} onChange={event => setEditForm(current => ({ ...current, price: event.target.value }))} style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
                Sale price (Tk, optional)
                <input type="number" min="0" step="1" value={editForm.oldPrice} onChange={event => setEditForm(current => ({ ...current, oldPrice: event.target.value }))} style={{ padding: "11px 12px", border: "1px solid #cbd5e1", borderRadius: "8px" }} />
              </label>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "10px", color: "#475569", fontWeight: "bold", fontSize: "13px" }}>
              <input type="checkbox" checked={editForm.available} onChange={event => setEditForm(current => ({ ...current, available: event.target.checked }))} />
              Available to customers
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "#475569", fontWeight: "bold", fontSize: "12px" }}>
              Replace image (optional)
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageChange} />
              <span style={{ color: "#94a3b8", fontWeight: "normal" }}>JPG, PNG, WEBP or GIF; maximum 5 MB.</span>
            </label>
            {imagePreview && <img src={imagePreview} alt="Food preview" style={{ width: "100%", maxHeight: "180px", objectFit: "cover", borderRadius: "10px" }} />}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" onClick={closeEditor} disabled={Boolean(busyFood)} style={{ padding: "10px 16px", border: "none", borderRadius: "8px", background: "#f1f5f9", color: "#475569", fontWeight: "bold", cursor: "pointer" }}>Cancel</button>
              <button type="submit" disabled={Boolean(busyFood)} style={{ padding: "10px 16px", border: "none", borderRadius: "8px", background: "#d84315", color: "white", fontWeight: "bold", cursor: busyFood ? "wait" : "pointer" }}>
                {busyFood ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
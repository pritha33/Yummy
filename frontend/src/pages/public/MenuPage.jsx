import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import axios from "axios";
import { resolveImageUrl } from "../../utils/imageUrl";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function MenuPage() {
  const location = useLocation();
  const [foods, setFoods] = useState([]);
  const [query, setQuery] = useState(() => location.state?.query || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { addItem } = useCart();

  useEffect(() => {
    let active = true;
    axios.get(`${API}/orders/foods`)
      .then(({ data }) => {
        if (active) setFoods(data.foods || []);
      })
      .catch(requestError => {
        if (active) setError(requestError.response?.data?.message || "Could not load the menu.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleFoods = useMemo(() => {
    const searchTerms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return foods.filter(food => {
      const searchableText = `${food.name || ""} ${food.description || ""} ${food.category || ""} ${food.price ?? ""}`.toLowerCase();
      return searchTerms.every(term => searchableText.includes(term));
    });
  }, [foods, query]);

  return (
    <main className="container" style={{ padding: "40px 20px", maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "30px" }}>
        <h1 style={{ fontSize: "32px", margin: 0 }}>All Food</h1>
        <span style={{ color: "#888" }}>{visibleFoods.length} {visibleFoods.length === 1 ? "item" : "items"}</span>
      </div>

      <input
        type="search"
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search foods, categories, or prices..."
        aria-label="Search menu"
        style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", marginBottom: "24px", border: "1px solid #ddd", borderRadius: "8px", fontSize: "15px" }}
      />

      {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
        {loading ? <p role="status">Loading menu...</p> : visibleFoods.map((food) => (
          <div key={food._id} style={{ display: "flex", gap: "20px", borderBottom: "1px solid #eee", paddingBottom: "20px" }}>
            
            {/* Text Details */}
            <div style={{ flex: 1 }}>
              <h2 onClick={() => navigate(`/food/${food._id}`)} style={{ margin: "0 0 5px", cursor: "pointer", fontSize: "22px" }}>
                {food.name}
              </h2>
              <h4 style={{ margin: "0 0 10px", color: "#444" }}>Tk {food.price}</h4>
              <p style={{ color: "#666", fontSize: "14px", marginBottom: "10px", lineHeight: "1.5" }}>
                {food.description}
              </p>
              {food.oldPrice > 0 && <span style={{ background: "#fff4f0", color: "#d84315", padding: "4px 10px", borderRadius: "4px", fontSize: "12px", fontWeight: "bold" }}>Bestseller</span>}
            </div>

            {/* Image & Add Button */}
            <div style={{ position: "relative", width: "150px", height: "120px", flexShrink: 0 }}>
              <img src={resolveImageUrl(food.image)} alt={food.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "12px" }} />
              <button 
                onClick={(e) => { e.stopPropagation(); addItem(food); }}
                style={{ position: "absolute", bottom: "-10px", right: "-10px", width: "40px", height: "40px", borderRadius: "50%", background: "white", border: "1px solid #eee", boxShadow: "0 4px 10px rgba(0,0,0,0.1)", fontSize: "20px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                ＋
              </button>
            </div>

          </div>
        ))}
        {!loading && !error && visibleFoods.length === 0 && (
          <p role="status" style={{ color: "#666", textAlign: "center", padding: "24px" }}>
            {foods.length ? "No foods match your search." : "No menu items are available right now."}
          </p>
        )}
      </div>
    </main>
  );
}
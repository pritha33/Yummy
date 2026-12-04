import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { resolveImageUrl } from "../../utils/imageUrl";
import { useCart } from "../../context/CartContext";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function FoodDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { addItem } = useCart();

  // Check if food was passed via state from Home page
  const passedFood = location.state?.food;

  const [food, setFood] = useState(passedFood || null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(!passedFood);
  
  // Customizations
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [removedIngredients, setRemovedIngredients] = useState([]);

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    const fetchFoodAndReviews = async () => {
      // If we already have the food from state, just fetch reviews (if it has a valid DB id)
      if (passedFood) {
        setFood(passedFood);
        setLoading(false);
        
        // Try to fetch reviews if this is a real MongoDB ID
        try {
          const revRes = await axios.get(`${API}/foods/${id}/reviews`);
          setReviews(revRes.data);
        } catch (err) {
          console.log("Could not fetch reviews (likely frontend-only item)", err);
        }
        return;
      }

      // Otherwise, fetch everything from backend
      try {
        const { data } = await axios.get(`${API}/foods/${id}`);
        setFood(data);
        
        const revRes = await axios.get(`${API}/foods/${id}/reviews`);
        setReviews(revRes.data);
      } catch (err) {
        console.error("Error loading food:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchFoodAndReviews();
  }, [id, passedFood]);

  const toggleExtra = (extra) => {
    if (selectedExtras.find((e) => e.name === extra.name)) {
      setSelectedExtras(selectedExtras.filter((e) => e.name !== extra.name));
    } else {
      setSelectedExtras([...selectedExtras, extra]);
    }
  };

  const toggleIngredient = (ing) => {
    if (removedIngredients.includes(ing)) {
      setRemovedIngredients(removedIngredients.filter((i) => i !== ing));
    } else {
      setRemovedIngredients([...removedIngredients, ing]);
    }
  };

  const calculateTotal = () => {
    const extrasTotal = selectedExtras.reduce((sum, e) => sum + e.price, 0);
    return (food?.price || 0) + extrasTotal;
  };

  const handleAddToCart = () => {
    const itemToAdd = {
      ...food,
      price: calculateTotal(),
      name: `${food.name} ${selectedExtras.length > 0 ? "(Custom)" : ""}`,
      description: removedIngredients.length > 0 ? `No ${removedIngredients.join(", ")}` : food.description
    };
    addItem(itemToAdd);
    navigate("/cart");
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      const token = getAuthToken();
      await axios.post(`${API}/foods/${id}/reviews`, 
        { rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Refresh reviews
      const revRes = await axios.get(`${API}/foods/${id}/reviews`);
      setReviews(revRes.data);
      setComment("");
      setRating(5);
      alert("Review added successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Please log in to leave a review.");
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) return <div style={{ padding: "60px", textAlign: "center" }}>Loading...</div>;
  if (!food) return <div style={{ padding: "60px", textAlign: "center" }}>Food not found</div>;

  // Default ingredients if passed from frontend data without them
  const displayIngredients = food.ingredients || ["Fresh Lettuce", "Tomato", "Cheese", "Special Sauce"];
  
  // Default extras if passed from frontend data without them
  const displayExtras = food.extras || [
    { name: "Extra cheese slice", price: 1.00 },
    { name: "Extra special sauce", price: 0.50 },
    { name: "Mushrooms", price: 1.50 }
  ];

  return (
    <main className="container" style={{ padding: "40px 20px", display: "flex", gap: "40px", flexWrap: "wrap" }}>
      
      {/* LEFT: Image & Info */}
      <div style={{ flex: "1 1 500px" }}>
        <img src={resolveImageUrl(food.image)} alt={food.name} style={{ width: "100%", borderRadius: "16px", objectFit: "cover", height: "400px" }} />
        
        <div style={{ display: "flex", gap: "20px", marginTop: "20px" }}>
          <div style={{ flex: 1, padding: "16px", background: "#f8f9fa", borderRadius: "12px" }}>
            <small style={{ color: "#666" }}>Preparation time</small>
            <h4 style={{ margin: "5px 0 0" }}>{food.time || food.prepTime || "15-20 min"}</h4>
          </div>
          <div style={{ flex: 1, padding: "16px", background: "#f8f9fa", borderRadius: "12px" }}>
            <small style={{ color: "#666" }}>Serving size</small>
            <h4 style={{ margin: "5px 0 0" }}>1 person</h4>
          </div>
        </div>
      </div>

      {/* RIGHT: Customizations & Cart */}
      <div style={{ flex: "1 1 400px" }}>
        <h1 style={{ fontSize: "32px", margin: "0 0 10px" }}>{food.name}</h1>
        <p style={{ color: "#666", fontSize: "15px", marginBottom: "20px" }}>{food.description}</p>
        <h2 style={{ fontSize: "24px", color: "#e8174b" }}>Tk {food.price.toFixed(2)}</h2>

        {/* Ingredients */}
        <div style={{ background: "#fff4f0", padding: "20px", borderRadius: "12px", marginTop: "20px" }}>
          <h3 style={{ margin: "0 0 5px" }}>Ingredients</h3>
          <p style={{ fontSize: "13px", color: "#666", marginBottom: "15px" }}>Untick anything you don't want.</p>
          {displayIngredients.map((ing) => (
            <label key={ing} style={{ display: "flex", alignItems: "center", gap: "10px", background: "white", padding: "12px", borderRadius: "8px", marginBottom: "8px", cursor: "pointer" }}>
              <input type="checkbox" checked={!removedIngredients.includes(ing)} onChange={() => toggleIngredient(ing)} style={{ width: "18px", height: "18px" }} />
              <span>{ing}</span>
            </label>
          ))}
        </div>

        {/* Extras */}
        <div style={{ marginTop: "20px" }}>
          <h3 style={{ margin: "0 0 5px" }}>Add extras</h3>
          <p style={{ fontSize: "13px", color: "#666", marginBottom: "15px" }}>Each extra adds to the price.</p>
          {displayExtras.map((extra) => (
            <label key={extra.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #eee", padding: "12px", borderRadius: "8px", marginBottom: "8px", cursor: "pointer" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <input type="checkbox" checked={!!selectedExtras.find(e => e.name === extra.name)} onChange={() => toggleExtra(extra)} style={{ width: "18px", height: "18px" }} />
                <span>{extra.name}</span>
              </div>
              <b>+Tk {extra.price.toFixed(2)}</b>
            </label>
          ))}
        </div>

        {/* Add Button */}
        <button onClick={handleAddToCart} style={{ width: "100%", padding: "16px", background: "#e8174b", color: "white", fontSize: "18px", fontWeight: "bold", borderRadius: "12px", border: "none", marginTop: "30px", cursor: "pointer" }}>
          Add to Cart • Tk {calculateTotal().toFixed(2)}
        </button>
      </div>

      {/* BOTTOM: Reviews Section */}
      <div style={{ width: "100%", marginTop: "40px", borderTop: "1px solid #eee", paddingTop: "40px" }}>
        <h2>Customer Reviews</h2>
        
        <div style={{ display: "flex", gap: "40px", flexWrap: "wrap", marginTop: "20px" }}>
          {/* Review Form */}
          <div style={{ flex: "1 1 300px", background: "#f8f9fa", padding: "20px", borderRadius: "12px" }}>
            <h3>Leave a Review</h3>
            <form onSubmit={handleReviewSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "15px" }}>
              <select value={rating} onChange={(e) => setRating(e.target.value)} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ccc" }}>
                <option value="5">⭐⭐⭐⭐⭐ (5/5)</option>
                <option value="4">⭐⭐⭐⭐ (4/5)</option>
                <option value="3">⭐⭐⭐ (3/5)</option>
                <option value="2">⭐⭐ (2/5)</option>
                <option value="1">⭐ (1/5)</option>
              </select>
              <textarea placeholder="What did you think?" value={comment} onChange={(e) => setComment(e.target.value)} required style={{ padding: "10px", borderRadius: "8px", border: "1px solid #ccc", minHeight: "100px" }} />
              <button type="submit" disabled={submitLoading} style={{ padding: "12px", background: "#202b3d", color: "white", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "bold" }}>
                {submitLoading ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          </div>

          {/* Review List */}
          <div style={{ flex: "2 1 400px" }}>
            {reviews.length === 0 ? <p style={{ color: "#666" }}>No reviews yet. Be the first to try it!</p> : null}
            {reviews.map((rev) => (
              <div key={rev._id} style={{ borderBottom: "1px solid #eee", paddingBottom: "15px", marginBottom: "15px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <b>{rev.name}</b>
                  <span>{"⭐".repeat(rev.rating)}</span>
                </div>
                <p style={{ margin: "5px 0 0", color: "#444" }}>{rev.comment}</p>
                {rev.reply && (
                  <div style={{ marginTop: "10px", padding: "10px 12px", background: "#f8f9fa", borderRadius: "8px" }}>
                    <b style={{ fontSize: "13px" }}>Yummy reply</b>
                    <p style={{ margin: "4px 0 0", color: "#555" }}>{rev.reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

    </main>
  );
}
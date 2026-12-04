import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useCart } from "../../context/CartContext";
import { resolveImageUrl } from "../../utils/imageUrl";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const categories = [
  { name: "Pizza", image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=300&q=80" },
  { name: "Biryani", image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=300&q=80" },
  { name: "Burgers", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300&q=80" },
  { name: "Fried Chicken", image: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=300&q=80" },
  { name: "Wraps & Bowls", image: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=300&q=80" },
  { name: "Desserts", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=300&q=80" },
  { name: "Cafe Drinks", image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300&q=80" },
];

export default function Home({ user, openAuth }) {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [foods, setFoods] = useState([]);
  const [foodLoading, setFoodLoading] = useState(true);
  const [foodError, setFoodError] = useState("");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [recentlyAddedId, setRecentlyAddedId] = useState("");
  const [cartNotice, setCartNotice] = useState("");

  useEffect(() => {
    let active = true;
    axios.get(`${API}/orders/foods`)
      .then(({ data }) => {
        if (active) setFoods(data.foods);
      })
      .catch((error) => {
        if (active) {
          setFoodError(error.response?.data?.message || "Could not load the menu. Please try again.");
        }
      })
      .finally(() => {
        if (active) setFoodLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(
    () => {
      const searchTerms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return foods.filter(food => {
        const matchesCategory = category === "All" || food.category === category;
        const searchableText = `${food.name || ""} ${food.description || ""} ${food.category || ""} ${food.price ?? ""}`.toLowerCase();
        const matchesSearch = searchTerms.every(term => searchableText.includes(term));
        return matchesCategory && matchesSearch;
      });
    },
    [foods, category, query]
  );

  // Clicking the card navigates to detail page
  const handleCardClick = (food) => {
    navigate(`/food/${food._id}`, { state: { food } });
  };

  // Clicking add to cart stops propagation so it doesn't open detail page
  const handleAddClick = (e, food) => {
    e.stopPropagation();
    if (user?.role !== "customer") {
      openAuth("customer", "login");
      return;
    }
    addItem(food);
    setRecentlyAddedId(food._id);
    setCartNotice(`${food.name} added to your cart.`);
    window.setTimeout(() => {
      setRecentlyAddedId(current => current === food._id ? "" : current);
      setCartNotice(current => current === `${food.name} added to your cart.` ? "" : current);
    }, 1800);
  };

  return (
    <main id="top" className="home">
      
      {/* 1. HERO SECTION */}
      <section className="hero container">
        <div className="hero-copy">
          <span className="hero-tag">✦ FIRST ORDER PRIVILEGE</span>
          <h1>Sign up for free delivery on your first order</h1>
          <p>
            Order mouthwatering handcrafted food favorites, artisan pizzas, and crispy
            crunch buckets delivered fresh to your door.
          </p>
          <div className="hero-actions">
            <span className="light-btn" style={{ display: "inline-block" }}>
              Claim Voucher
            </span>
            <span>◉ Valid on orders over Tk 15</span>
          </div>
        </div>
        <div className="hero-images">
          <img src="https://images.unsplash.com/photo-1579751626657-72bc17010498?w=600&q=85" alt="Fresh artisan pizza" />
          <img src="https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=500&q=85" alt="Crispy chicken" />
        </div>
      </section>

      {/* 2. CATEGORIES SECTION */}
      <section className="container category-section">
        <div className="section-heading">
          <div>
            <h2>Your favourite cuisines</h2>
            <p>Tap to explore chef selections and instant cafe takeaways</p>
          </div>
          <div className="category-arrows">
            <button onClick={() => document.getElementById("category-list").scrollBy({ left: -250, behavior: "smooth" })}>‹</button>
            <button onClick={() => document.getElementById("category-list").scrollBy({ left: 250, behavior: "smooth" })}>›</button>
          </div>
        </div>
        <div className="category-list" id="category-list">
          <button
            className={`category-item ${category === "All" ? "selected" : ""}`}
            onClick={() => setCategory("All")}
          >
            <span className="category-image all-deals">%</span>
            <b>All Deals</b>
          </button>
          {categories.map((c) => (
            <button
              className={`category-item ${category === c.name ? "selected" : ""}`}
              key={c.name}
              onClick={() => setCategory(c.name)}
            >
              <img className="category-image" src={c.image} alt={c.name} />
              <b>{c.name}</b>
            </button>
          ))}
        </div>
      </section>

      {/* 3. MENU SECTION */}
      <section className="container menu-section" id="menu">
        <div className="section-heading menu-heading">
          <div>
            <h2>Chef specials & good deals</h2>
            <p>Freshly prepared favourites, made just for you</p>
          </div>
          <input
            className="menu-search"
            placeholder="Search the menu..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) setCategory("All");
            }}
          />
        </div>
        {query.trim() && <p aria-live="polite" style={{ color: "#64748b", fontSize: "13px" }}>{visible.length} menu item{visible.length === 1 ? "" : "s"} found</p>}
        {cartNotice && <p className="cart-add-notice" role="status" aria-live="polite">{cartNotice}</p>}

        {foodLoading && <p className="empty-state">Loading menu...</p>}
        {foodError && <p className="empty-state" role="alert">{foodError}</p>}
        {!foodLoading && !foodError && (
          <>
            <div className="food-grid">
              {visible.map((food, i) => (
                <article
                  className="food-card"
                  key={food._id}
                  onClick={() => handleCardClick(food)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="food-photo">
                    <img src={resolveImageUrl(food.image)} alt={food.name} />
                    <span className="food-time">{food.time || food.prepTime || "15-20 min"}</span>
                    {i === 0 && <span className="deal-tag">1+1 Zinger Deal</span>}
                  </div>
                  <div className="food-info">
                    <span className="food-category">{food.category}</span>
                    <h3>{food.name}</h3>
                    <p>{food.description}</p>
                    <div className="food-bottom">
                      <div>
                        <b>Tk {food.price.toFixed(2)}</b>{" "}
                        {food.oldPrice > food.price && <del>Tk {food.oldPrice.toFixed(2)}</del>}
                      </div>
                      <button
                        className={`food-add-button${recentlyAddedId === food._id ? " just-added" : ""}`}
                        aria-label={`Add ${food.name} to cart`}
                        onClick={(e) => handleAddClick(e, food)}
                      >
                        {recentlyAddedId === food._id ? "✓" : "＋"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {visible.length === 0 && (
              <p className="empty-state">
                No dishes found.
                <button type="button" onClick={() => { setQuery(""); setCategory("All"); }} style={{ marginLeft: "8px", border: 0, background: "none", color: "#d84315", fontWeight: "bold", cursor: "pointer" }}>
                  Clear search
                </button>
              </p>
            )}
          </>
        )}

        {/* 4. VIEW FULL MENU BUTTON */}
        <div style={{ textAlign: "center", marginTop: "40px", marginBottom: "20px" }}>
          <button
            onClick={() => navigate("/menu", { state: { query } })}
            style={{
              padding: "14px 32px",
              background: "#202b3d",
              color: "white",
              borderRadius: "30px",
              fontSize: "16px",
              fontWeight: "600",
              border: "none",
              cursor: "pointer",
              transition: "background 0.2s"
            }}
            onMouseOver={(e) => (e.target.style.background = "#e8174b")}
            onMouseOut={(e) => (e.target.style.background = "#202b3d")}
          >
            View Full Menu →
          </button>
        </div>
      </section>

      {/* 5. STORY SECTION */}
      <section className="container story-section" id="story">
        <div className="story-image">
          <img src="https://images.unsplash.com/photo-1579751626657-72bc17010498?w=900&q=85" alt="Freshly baked pizza" />
        </div>
        <div className="story-copy">
          <span className="eyebrow">KITCHEN FRESH DAILY</span>
          <h2>What are you in the mood for today?</h2>
          <p>
            Anything you crave, whenever you crave it. A warm roasted brew when you wake up, hot
            crispy wings for late-night study sessions, or artisan wood-fired sourdough pizzas
            when friends ring the bell. We connect you with fresh, delicious food from our kitchen.
          </p>
          <div className="story-pills">
            <span>Specialty Coffee</span>
            <span>Crispy Chicken</span>
            <span>Stone-oven Pizzas</span>
            <span>Quick Desserts</span>
          </div>
        </div>
      </section>

      {/* 6. TRUST STRIP */}
      <section className="container trust-strip">
        <div>
          <b>30 min</b>
          <span>Fast delivery promise</span>
        </div>
        <div>
          <b>Fresh daily</b>
          <span>Made when you order</span>
        </div>
        <div>
          <b>Easy & secure</b>
          <span>Cash on delivery available</span>
        </div>
      </section>

    </main>
  );
}
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getAuthToken } from "../../utils/authStorage";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STAR_COLORS = { 5: "#22c55e", 4: "#84cc16", 3: "#eab308", 2: "#f97316", 1: "#ef4444" };

function getReviewerName(review) {
  return review.user?.name || review.name || "Customer";
}

function getReviewDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString();
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState("All Reviews");
  const [search, setSearch] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingReview, setSavingReview] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchReviews = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/orders/admin/reviews`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setReviews(data.reviews || []);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load customer reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
    const interval = setInterval(fetchReviews, 15000);
    return () => clearInterval(interval);
  }, [fetchReviews]);

  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
    : 0;
  const starDistribution = [5, 4, 3, 2, 1].map(star => {
    const count = reviews.filter(review => Number(review.rating) === star).length;
    return { star, count, percentage: reviews.length ? Math.round((count / reviews.length) * 100) : 0 };
  });

  const filterOptions = [
    { label: "All Reviews", count: reviews.length },
    ...[5, 4, 3, 2, 1].map(star => ({
      label: `${star} Stars`,
      count: reviews.filter(review => Number(review.rating) === star).length
    })),
    { label: "Needs Attention", count: reviews.filter(review => Number(review.rating) <= 2).length },
    { label: "Unreplied", count: reviews.filter(review => !review.reply?.trim()).length }
  ];

  const visibleReviews = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reviews.filter(review => {
      const rating = Number(review.rating);
      if (filter.endsWith("Stars") && rating !== Number(filter[0])) return false;
      if (filter === "Needs Attention" && rating > 2) return false;
      if (filter === "Unreplied" && review.reply?.trim()) return false;
      if (!query) return true;

      const searchableText = [
        getReviewerName(review),
        review.user?.email,
        review.food?.name,
        review.comment
      ].filter(Boolean).join(" ").toLowerCase();
      return searchableText.includes(query);
    });
  }, [filter, reviews, search]);

  const saveReply = async (event, review) => {
    event.preventDefault();
    const reply = (replyDrafts[review._id] ?? review.reply ?? "").trim();
    if (!reply) {
      setError("Enter a reply before saving.");
      return;
    }

    setSavingReview(review._id);
    setError("");
    setNotice("");
    try {
      const { data } = await axios.patch(
        `${API}/orders/admin/reviews/${review._id}/reply`,
        { reply },
        { headers: { Authorization: `Bearer ${getAuthToken()}` } }
      );
      setReviews(current => current.map(item => item._id === review._id ? data.review : item));
      setReplyDrafts(current => ({ ...current, [review._id]: data.review.reply }));
      setNotice("Reply saved.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save your reply.");
    } finally {
      setSavingReview("");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div>
        <h1 style={{ fontSize: "28px", fontWeight: "900", color: "#1e293b", margin: "0 0 4px 0" }}>Customer Reviews</h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>Review customer feedback and respond to comments.</p>
      </div>

      {error && <div role="alert" style={{ color: "#b91c1c", backgroundColor: "#fef2f2", padding: "12px 16px", borderRadius: "8px" }}>{error}</div>}
      {notice && <div role="status" style={{ color: "#15803d", backgroundColor: "#f0fdf4", padding: "12px 16px", borderRadius: "8px" }}>{notice}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 1fr) minmax(320px, 2fr)", gap: "20px" }}>
        <div style={{ backgroundColor: "white", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <p style={{ color: "#64748b", fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", margin: "0 0 8px 0" }}>Overall Rating</p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", marginBottom: "8px" }}>
            <h2 style={{ fontSize: "36px", fontWeight: "900", color: "#1e293b", margin: 0, lineHeight: 1 }}>
              {reviews.length ? averageRating.toFixed(1) : "—"}
            </h2>
            <span aria-label={`${averageRating.toFixed(1)} out of 5 stars`} style={{ fontSize: "18px", color: "#eab308", letterSpacing: "2px" }}>
              {"★".repeat(Math.round(averageRating))}{"☆".repeat(5 - Math.round(averageRating))}
            </span>
          </div>
          <p style={{ color: "#64748b", fontSize: "13px", fontWeight: "bold", margin: 0 }}>
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div style={{ backgroundColor: "white", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
            <p style={{ color: "#64748b", fontSize: "12px", fontWeight: "bold", textTransform: "uppercase", margin: 0 }}>Star Distribution</p>
            <span style={{ backgroundColor: "#f0fdf4", color: "#15803d", padding: "2px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: "bold" }}>
              {reviews.length} total
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {starDistribution.map(row => (
              <div key={row.star} style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", fontWeight: "bold", color: "#475569" }}>
                <span style={{ width: "10px" }}>{row.star}</span>
                <span style={{ color: "#eab308" }}>★</span>
                <div style={{ flex: 1, height: "6px", backgroundColor: "#f1f5f9", borderRadius: "4px", overflow: "hidden" }}>
                  <div style={{ width: `${row.percentage}%`, height: "100%", backgroundColor: STAR_COLORS[row.star], borderRadius: "4px" }} />
                </div>
                <span style={{ width: "55px", textAlign: "right" }}>{row.count} ({row.percentage}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ backgroundColor: "white", padding: "12px", borderRadius: "12px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {filterOptions.map(option => (
            <button
              key={option.label}
              onClick={() => setFilter(option.label)}
              style={{
                padding: "8px 12px", borderRadius: "8px", border: "none", fontSize: "13px", fontWeight: "bold", cursor: "pointer",
                backgroundColor: filter === option.label ? "#fff4f0" : "transparent",
                color: filter === option.label ? "#d84315" : "#64748b"
              }}
            >
              {option.label} ({option.count})
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search reviews, customer, or food..."
          aria-label="Search reviews"
          style={{ padding: "10px 16px", borderRadius: "8px", border: "1px solid #e2e8f0", width: "min(300px, 100%)", fontSize: "13px", outline: "none" }}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {loading ? (
          <p role="status" style={{ color: "#64748b" }}>Loading reviews...</p>
        ) : visibleReviews.length === 0 ? (
          <div style={{ backgroundColor: "white", padding: "32px", borderRadius: "16px", border: "1px solid #e2e8f0", textAlign: "center", color: "#64748b" }}>
            {reviews.length ? "No reviews match your search or filter." : "No customer reviews yet."}
          </div>
        ) : visibleReviews.map(review => {
          const reviewerName = getReviewerName(review);
          const draft = replyDrafts[review._id] ?? review.reply ?? "";
          return (
            <div key={review._id} style={{ backgroundColor: "white", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ width: "48px", height: "48px", flexShrink: 0, borderRadius: "50%", backgroundColor: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", fontWeight: "bold", color: "#475569" }}>
                    {reviewerName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "bold", color: "#1e293b" }}>{reviewerName}</h4>
                    <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                      {review.food?.name || "Menu item"}
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div aria-label={`${review.rating} out of 5 stars`} style={{ fontSize: "16px", color: "#eab308", letterSpacing: "2px" }}>
                    {"★".repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}
                    <span style={{ color: "#e2e8f0" }}>
                      {"★".repeat(5 - Math.max(0, Math.min(5, Number(review.rating) || 0)))}
                    </span>
                  </div>
                  <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#94a3b8" }}>{getReviewDate(review.createdAt)}</p>
                </div>
              </div>

              <p style={{ margin: "0 0 16px 0", fontSize: "14px", color: "#334155", lineHeight: "1.6", whiteSpace: "pre-wrap" }}>{review.comment}</p>

              <form onSubmit={event => saveReply(event, review)} style={{ display: "flex", gap: "12px", borderTop: "1px solid #f1f5f9", paddingTop: "16px" }}>
                <input
                  type="text"
                  value={draft}
                  maxLength={1000}
                  onChange={event => setReplyDrafts(current => ({ ...current, [review._id]: event.target.value }))}
                  placeholder="Write a public reply..."
                  aria-label={`Reply to ${reviewerName}`}
                  style={{ flex: 1, minWidth: 0, backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px 16px", fontSize: "13px", outline: "none" }}
                />
                <button
                  type="submit"
                  disabled={savingReview === review._id}
                  style={{ backgroundColor: "#d84315", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", fontWeight: "bold", fontSize: "13px", cursor: savingReview === review._id ? "wait" : "pointer", opacity: savingReview === review._id ? 0.7 : 1 }}
                >
                  {savingReview === review._id ? "Saving..." : review.reply ? "Update Reply" : "Reply"}
                </button>
              </form>
              {review.reply && (
                <div style={{ marginTop: "12px", backgroundColor: "#f8fafc", padding: "12px 16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <p style={{ margin: "0 0 4px 0", fontSize: "12px", fontWeight: "bold", color: "#1e293b" }}>Manager Reply</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b", whiteSpace: "pre-wrap" }}>{review.reply}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

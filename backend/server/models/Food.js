import mongoose from "mongoose";

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, index: true },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    oldPrice: { type: Number, default: 0 },
    sku: { type: String, default: "" },
    prepTime: { type: String, default: "15-20 min" },
    station: { type: String, default: "Main Kitchen" },
    available: { type: Boolean, default: true },
    
    // NEW: Reviews & Customizations
    averageRating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    ingredients: { type: [String], default: ["Fresh Lettuce", "Tomato", "Cheese", "Special Sauce"] },
    extras: { 
      type: [{ name: String, price: Number }], 
      default: [
        { name: "Extra cheese slice", price: 1.00 },
        { name: "Extra special sauce", price: 0.50 },
        { name: "Mushrooms", price: 1.50 }
      ] 
    }
  },
  { timestamps: true }
);

foodSchema.pre("validate", function () {
  if (!this.slug && this.name) {
    const nameSlug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    this.slug = `${nameSlug || "food"}-${this._id.toString()}`;
  }
});

export default mongoose.model("Food", foodSchema);
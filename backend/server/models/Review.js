import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  food: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', default: null },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
reply: { type: String, default: null }}, { timestamps: true });

export default mongoose.model('Review', reviewSchema);
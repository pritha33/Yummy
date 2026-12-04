import express from "express";
import Food from "../models/Food.js";
import Review from "../models/Review.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = express.Router();

// Get single food
router.get('/:id', async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) return res.status(404).json({ message: 'Food not found' });
    res.json(food);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get reviews for food
router.get('/:id/reviews', async (req, res) => {
  try {
    const reviews = await Review.find({ food: req.params.id }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Post a review
router.post('/:id/reviews', requireAuth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const review = new Review({
      food: req.params.id,
      user: req.user._id,
      name: req.user.name || "Customer",
      rating: Number(rating),
      comment
    });
    await review.save();

    // Update Food rating stats
    const allReviews = await Review.find({ food: req.params.id });
    const food = await Food.findById(req.params.id);
    food.numReviews = allReviews.length;
    food.averageRating = allReviews.reduce((acc, item) => item.rating + acc, 0) / allReviews.length;
    await food.save();

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
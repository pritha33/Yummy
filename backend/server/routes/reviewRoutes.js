import express from 'express';
import Review from '../models/Review.js';
import Food from '../models/Food.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = express.Router();

// Get reviews for a specific food
router.get('/:foodId', async (req, res) => {
  try {
    const reviews = await Review.find({ food: req.params.foodId }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a review (Protected)
router.post('/:foodId', requireAuth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    
    const review = new Review({
      food: req.params.foodId,
      user: req.user._id, // from auth middleware
      name: req.user.name || "Customer",
      rating: Number(rating),
      comment
    });

    await review.save();

    // Update Food average rating
    const food = await Food.findById(req.params.foodId);
    const allReviews = await Review.find({ food: req.params.foodId });
    
    food.numReviews = allReviews.length;
    food.averageRating = allReviews.reduce((acc, item) => item.rating + acc, 0) / allReviews.length;
    await food.save();

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
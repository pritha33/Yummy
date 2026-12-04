import express from "express";
import mongoose from "mongoose";
import Staff from "../models/Staff.js";
import { requireAuth, allowRoles } from "../middleware/requireAuth.js";

const router = express.Router();

// GET: All Staff
router.get("/", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const staff = await Staff.find().sort({ createdAt: -1 });
    res.json({ staff });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Add New Staff
router.post("/", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const staff = await Staff.create(req.body);
    res.status(201).json({ staff });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update a staff member
router.put("/:id", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid staff ID." });
    }

    const allowedFields = ["name", "role", "email", "phone", "shift", "status"];
    const updates = Object.fromEntries(
      allowedFields
        .filter(field => req.body[field] !== undefined)
        .map(field => [field, req.body[field]])
    );
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!staff) return res.status(404).json({ message: "Staff member not found." });

    res.json({ staff });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Remove a staff member
router.delete("/:id", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid staff ID." });
    }

    const staff = await Staff.findByIdAndDelete(req.params.id);
    if (!staff) return res.status(404).json({ message: "Staff member not found." });

    res.json({ message: "Staff member deleted." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
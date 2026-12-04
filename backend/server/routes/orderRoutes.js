import express from "express";
import mongoose from "mongoose";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import Review from "../models/Review.js";
import { requireAuth, allowRoles, refreshUserRole } from "../middleware/requireAuth.js";

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, "../uploads");

fs.mkdirSync(uploadsDir, { recursive: true });

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const extension = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, WEBP, and GIF images are allowed."));
    }
    cb(null, true);
  }
});

function uploadImageErrorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE"
      ? "Image must be 5 MB or smaller."
      : err.message;
    return res.status(400).json({ message });
  }
  if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
}

function removeUploadedImage(imageUrl) {
  if (!imageUrl?.startsWith("/uploads/")) return;
  const filename = path.basename(imageUrl);
  const filePath = path.join(uploadsDir, filename);
  fs.rm(filePath, { force: true }, () => {});
}

const DELIVERY_FEE = 60;
const RIDER_EARNING_PER_DELIVERY = 60;

const labels = {
  pending: "Order Placed",
  confirmed: "Order Confirmed",
  preparing: "Kitchen Preparing",
  ready_for_pickup: "Prepared & Boxed",
  picked: "Picked by Delivery Partner",
  in_transit: "On the Way",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

// ========================================
// CUSTOMER & GENERAL ROUTES
// ========================================

// GET: Available foods
router.get("/foods", async (req, res) => {
  try {
    const foods = await Food.find({ available: true });
    res.json({ foods });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Customer places an order
router.post(
  "/",
  requireAuth,
  allowRoles("customer"),
  async (req, res) => {
    try {
      const { items, shippingAddress } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Your cart is empty." });
      }

      if (
        !shippingAddress?.name ||
        !shippingAddress?.phone ||
        !shippingAddress?.address
      ) {
        return res.status(400).json({ message: "Complete delivery information." });
      }

      let subtotal = 0;
      const orderItems = [];

      for (const item of items) {
        const foodId = item?.foodId ?? item?._id;
        if (!mongoose.isObjectIdOrHexString(foodId)) {
          return res.status(400).json({
            message: "Your basket contains an outdated food item. Remove it and add it again from the current menu."
          });
        }

        const food = await Food.findById(foodId);
        if (!food || !food.available) {
          throw new Error(`${item.name || "Item"} is unavailable.`);
        }

        const quantity = Number(item.quantity);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
          throw new Error("Invalid quantity.");
        }

        const unitPrice = food.price;
        const lineTotal = unitPrice * quantity;
        subtotal += lineTotal;

        orderItems.push({
          food: food._id,
          name: food.name,
          image: food.image,
          quantity,
          basePrice: food.price,
          note: "",
          lineTotal
        });
      }

      const total = subtotal + DELIVERY_FEE;

      const order = await Order.create({
        customer: req.user._id,
        items: orderItems,
        subtotal,
        deliveryFee: DELIVERY_FEE,
        total,
        paymentMethod: "COD",
        paymentStatus: "pending",
        shippingAddress,
        status: "pending",
        deliveryPartner: null,
        statusLog: [{
          status: "pending",
          label: labels.pending,
          note: "Order placed successfully.",
          updatedBy: req.user._id
        }]
      });

      res.status(201).json({ message: "Order placed successfully.", order });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }
);

// GET: Customer order history
router.get("/my", requireAuth, allowRoles("customer"), async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate("deliveryPartner", "name phone")
      .select("-riderEarning")
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ========================================
// DELIVERY ROUTES
// ========================================

// GET: Rider dashboard data, including admin offers and claimable orders
router.get("/delivery/dashboard", requireAuth, refreshUserRole, allowRoles("delivery"), async (req, res) => {
  try {
    if (!Number.isFinite(RIDER_EARNING_PER_DELIVERY) || RIDER_EARNING_PER_DELIVERY < 0) {
      return res.status(500).json({ message: "Rider earnings are not configured correctly." });
    }

    const activeStatuses = ["confirmed", "preparing", "ready_for_pickup", "picked", "in_transit"];
    const orders = await Order.find({
      status: { $in: ["confirmed", "preparing", "ready_for_pickup"] },
      deliveryPartner: null,
      $or: [
        { assignedDeliveryPartner: req.user._id },
        { assignedDeliveryPartner: null, deliveryDeclinedBy: { $ne: req.user._id } }
      ]
    })
      .populate("customer", "name phone")
      .populate("assignedDeliveryPartner", "name phone")
      .sort({ createdAt: -1 });

    const assignedOrders = orders.filter(
      order => order.assignedDeliveryPartner?._id?.toString() === String(req.user._id)
    );
    const availableOrders = orders.filter(
      order => !order.assignedDeliveryPartner
    );
    const activeOrders = await Order.find({
      deliveryPartner: req.user._id,
      status: { $in: activeStatuses }
    })
      .populate("customer", "name phone")
      .sort({ updatedAt: -1 });
    const history = await Order.find({
      deliveryPartner: req.user._id,
      status: "delivered"
    })
      .populate("customer", "name phone")
      .sort({ updatedAt: -1 });

    res.json({
      assignedOrders,
      availableOrders,
      activeOrders,
      history,
      earnings: {
        perDelivery: RIDER_EARNING_PER_DELIVERY,
        completedDeliveries: history.length,
        total: history.reduce(
          (sum, order) => sum + (order.riderEarning ?? RIDER_EARNING_PER_DELIVERY),
          0
        )
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Verified riders available for admin assignment
router.get("/delivery-partners", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const User = mongoose.model("User");
    const riders = await User.find({
      role: "delivery",
      emailVerified: true
    }).select("name email phone vehicle").sort({ name: 1 });
    res.json({ riders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Admin offers an order to a specific rider
router.post("/:id/assign", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const { deliveryPartnerId } = req.body;
    if (!mongoose.isValidObjectId(deliveryPartnerId)) {
      return res.status(400).json({ message: "Select a valid delivery partner." });
    }
    const User = mongoose.model("User");
    const rider = await User.findOne({
      _id: deliveryPartnerId,
      role: "delivery",
      emailVerified: true
    }).select("name phone vehicle");
    if (!rider) {
      return res.status(404).json({ message: "Verified delivery partner not found." });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (!["confirmed", "preparing", "ready_for_pickup"].includes(order.status)) {
      return res.status(400).json({ message: "Confirm the order before assigning a rider." });
    }
    if (order.deliveryPartner) {
      return res.status(409).json({ message: "A rider has already accepted this order." });
    }

    order.assignedDeliveryPartner = rider._id;
    order.deliveryOfferStatus = "offered";
    order.deliveryDeclinedBy = order.deliveryDeclinedBy.filter(
      id => id.toString() !== rider._id.toString()
    );
    order.statusLog.push({
      status: "delivery_assigned",
      label: "Rider Assigned",
      note: `Delivery offer sent to ${rider.name}.`,
      updatedBy: req.user.role === "admin" ? undefined : req.user._id
    });
    await order.save();
    res.json({ message: "Delivery offer sent to rider.", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Rider accepts an admin offer or claims an open order
router.post("/:id/accept", requireAuth, refreshUserRole, allowRoles("delivery"), async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ["confirmed", "preparing", "ready_for_pickup"] },
        deliveryPartner: null,
        $or: [
          { assignedDeliveryPartner: req.user._id },
          {
            assignedDeliveryPartner: null,
            deliveryDeclinedBy: { $ne: req.user._id }
          }
        ]
      },
      {
        $set: {
          deliveryPartner: req.user._id,
          assignedDeliveryPartner: req.user._id,
          deliveryOfferStatus: "accepted"
        },
        $push: {
          statusLog: {
            status: "delivery_accepted",
            label: "Rider Accepted Delivery",
            note: "The delivery partner accepted this order.",
            updatedBy: req.user._id,
            createdAt: new Date()
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(409).json({ message: "This delivery offer is no longer available." });
    }
    res.json({ message: "Delivery accepted successfully.", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Rider refuses an assigned offer or skips an open order
router.post("/:id/refuse", requireAuth, refreshUserRole, allowRoles("delivery"), async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ["confirmed", "preparing", "ready_for_pickup"] },
        deliveryPartner: null,
        $or: [
          { assignedDeliveryPartner: req.user._id },
          { assignedDeliveryPartner: null }
        ]
      },
      {
        $set: {
          assignedDeliveryPartner: null,
          deliveryOfferStatus: "declined"
        },
        $addToSet: { deliveryDeclinedBy: req.user._id },
        $push: {
          statusLog: {
            status: "delivery_refused",
            label: "Rider Refused Delivery",
            note: "The delivery partner refused or skipped this offer.",
            updatedBy: req.user._id
          }
        }
      },
      { new: true, runValidators: true }
    );
    if (!order) {
      return res.status(409).json({ message: "This delivery offer is no longer available." });
    }
    res.json({ message: "Delivery offer refused.", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ========================================
// ADMIN ROUTES (Placed BEFORE /:id)
// ========================================

// GET: All orders
router.get("/all", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("customer", "name phone")
      .populate("assignedDeliveryPartner", "name phone vehicle")
      .populate("deliveryPartner", "name phone vehicle")
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Admin Dashboard Stats
router.get("/admin/stats", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const orders = await Order.find({});
    
    // Calculate real stats from the database
    const totalOrders = orders.length;
    const revenue = Math.round(orders.reduce((sum, o) => sum + o.total, 0) * 100) / 100;
    const pending = orders.filter(o => o.status === "pending").length;
    const preparing = orders.filter(o => o.status === "preparing").length;
    const ready = orders.filter(o => o.status === "ready_for_pickup").length;
    const onDelivery = orders.filter(o => o.status === "picked" || o.status === "in_transit").length;
    
    res.json({ 
      totalOrders, 
      revenue, 
      pending, 
      preparing,
      ready,
      onDelivery
    });
  } catch (err) { 
    res.status(500).json({ message: err.message }); 
  }
});

// GET: Admin Reviews
router.get("/admin/reviews", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const reviews = await Review.find({})
      .populate("user", "name email")
      .populate("food", "name")
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) { 
    res.status(500).json({ message: err.message }); 
  }
});

router.patch("/admin/reviews/:id/reply", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid review ID." });
    }

    const reply = String(req.body.reply || "").trim();
    if (!reply || reply.length > 1000) {
      return res.status(400).json({ message: "Reply must contain 1 to 1000 characters." });
    }

    const review = await Review.findById(req.params.id)
      .populate("user", "name email")
      .populate("food", "name");
    if (!review) return res.status(404).json({ message: "Review not found." });

    review.reply = reply;
    await review.save();
    res.json({ review });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Create Food
router.post(
 "/foods",
 requireAuth,
 allowRoles("admin"),
 imageUpload.single("image"),
 uploadImageErrorHandler,
 async (req, res) => {
   try {
     if (!req.file) {
       return res.status(400).json({ message: "Please upload a food image." });
     }

     const food = await Food.create({
       name: req.body.name,
       description: req.body.description,
       category: req.body.category,
       price: Number(req.body.price),
       oldPrice: req.body.oldPrice ? Number(req.body.oldPrice) : 0,
       prepTime: req.body.prepTime,
       available: req.body.available === "true" || req.body.available === true,
       image: `/uploads/${req.file.filename}`
     });
     res.status(201).json({ food });
   } catch (error) {
     if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
     res.status(400).json({ message: error.message });
   }
 }
);

// PUT: Update Food
router.put(
  "/foods/:id",
  requireAuth,
  allowRoles("admin"),
  imageUpload.single("image"),
  uploadImageErrorHandler,
  async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: "Invalid food ID." });
    }

    const updates = {};
    for (const field of ["name", "description", "category", "prepTime"]) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (req.body.price !== undefined) updates.price = Number(req.body.price);
    if (req.body.oldPrice !== undefined) {
      updates.oldPrice = req.body.oldPrice === "" ? 0 : Number(req.body.oldPrice);
    }
    if (req.body.available !== undefined) {
      updates.available = req.body.available === true || req.body.available === "true";
    }
    if (req.file) updates.image = `/uploads/${req.file.filename}`;

    if ((updates.price !== undefined && (!Number.isFinite(updates.price) || updates.price < 0))
      || (updates.oldPrice !== undefined && (!Number.isFinite(updates.oldPrice) || updates.oldPrice < 0))) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: "Food prices must be valid non-negative numbers." });
    }

    const currentFood = await Food.findById(req.params.id);
    if (!currentFood) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: "Food item not found." });
    }

    const previousImage = currentFood.image;
    const food = await Food.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (req.file) removeUploadedImage(previousImage);
    res.json({ food });
  } catch (error) {
    if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Delete Food
router.delete("/foods/:id", requireAuth, allowRoles("admin"), async (req, res) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);
    if (food) removeUploadedImage(food.image);
    res.json({ message: "Food deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ========================================
// SHARED ROUTES (Keep :id LAST)
// ========================================

// GET: Single order details
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "name phone")
      .populate("deliveryPartner", "name phone");

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    const isCustomer = req.user.role === "customer" && order.customer?._id?.toString() === String(req.user._id);
    const isRider = req.user.role === "delivery" && order.deliveryPartner?._id?.toString() === String(req.user._id);
    const isAdmin = req.user.role === "admin";

    if (!isCustomer && !isRider && !isAdmin) {
      return res.status(403).json({ message: "Access denied." });
    }

    const responseOrder = order.toObject();
    if (isCustomer) delete responseOrder.riderEarning;
    res.json({ order: responseOrder });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH: Kitchen/Admin and assigned delivery partner update status
router.patch("/:id/status", requireAuth, refreshUserRole, async (req, res) => {
  try {
    const { status, estimatedPrepTime, note } = req.body;
    const kitchenStatuses = ["confirmed", "preparing", "ready_for_pickup"];
    const riderStatuses = ["picked", "in_transit", "delivered"];

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    const isKitchen = req.user.role === "admin" && kitchenStatuses.includes(status);
    const isRider = req.user.role === "delivery" && order.deliveryPartner?.toString() === String(req.user._id) && riderStatuses.includes(status);

    if (!isKitchen && !isRider) {
      return res.status(403).json({ message: "You cannot update this order." });
    }

    const allowedTransitions = {
      pending: ["confirmed"],
      confirmed: ["preparing"],
      preparing: ["ready_for_pickup"],
      ready_for_pickup: ["picked"],
      picked: ["in_transit"],
      in_transit: ["delivered"]
    };

    if (!allowedTransitions[order.status]?.includes(status)) {
      return res.status(400).json({ message: "Invalid order status transition." });
    }

    if (status === "confirmed") {
      const prep = Number(estimatedPrepTime);
      if (!Number.isInteger(prep) || prep < 1 || prep > 240) {
        return res.status(400).json({ message: "Enter preparation time between 1 and 240 minutes." });
      }
      order.estimatedPrepTime = prep;
      order.estimatedArrivalMinutes = prep + 20;
    }

    order.status = status;
    if (status === "delivered") {
      if (!Number.isFinite(RIDER_EARNING_PER_DELIVERY) || RIDER_EARNING_PER_DELIVERY < 0) {
        return res.status(500).json({ message: "Rider earnings are not configured correctly." });
      }
      order.paymentStatus = "paid";
      order.riderEarning = RIDER_EARNING_PER_DELIVERY;
    }

    order.statusLog.push({
      status,
      label: labels[status],
      note: String(note || labels[status]).slice(0, 300),
      updatedBy: req.user.role === "admin" ? undefined : req.user._id
    });

    await order.save();
    res.json({ message: "Order status updated successfully.", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({

  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  items: [{
    food: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Food"
    },

    name: String,

    image: String,

    quantity: Number,

    basePrice: Number,

    bunId: String,

    bunName: String,

    addonIds: [String],

    addonNames: [String],

    note: String,

    lineTotal: Number
  }],

  subtotal: {
    type: Number,
    required: true
  },

  deliveryFee: {
    type: Number,
    default: 60
  },

  total: {
    type: Number,
    required: true
  },

  paymentMethod: {
    type: String,
    enum: ["COD"],
    default: "COD"
  },

  paymentStatus: {
    type: String,
    enum: ["pending", "paid"],
    default: "pending"
  },

  shippingAddress: {
    name: String,
    phone: String,
    address: String,
    area: String
  },

  status: {
    type: String,
    enum: [
      "pending",
      "confirmed",
      "preparing",
      "ready_for_pickup",
      "picked",
      "in_transit",
      "delivered",
      "cancelled"
    ],
    default: "pending"
  },

  estimatedPrepTime: Number,

  estimatedArrivalMinutes: Number,

  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  assignedDeliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  deliveryOfferStatus: {
    type: String,
    enum: ["unassigned", "offered", "accepted", "declined"],
    default: "unassigned"
  },

  deliveryDeclinedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],

  riderEarning: {
    type: Number,
    default: null
  },

  statusLog: [{
    status: String,
    label: String,
    note: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]

}, { timestamps: true });

export default mongoose.model("Order", orderSchema);
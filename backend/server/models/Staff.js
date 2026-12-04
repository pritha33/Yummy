import mongoose from "mongoose";

const staffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, required: true, enum: ["Chef", "Delivery", "Cashier", "Admin"] },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  shift: { type: String, required: true, enum: ["Morning", "Evening", "Night"] },
  status: { type: String, default: "Active", enum: ["Active", "Offline"] },
}, { timestamps: true });

export default mongoose.model("Staff", staffSchema);
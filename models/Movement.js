import mongoose from "mongoose";
const movementSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  type: { type: String, enum: ["purchase", "sale", "adjustment"], required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, default: 0, min: 0 },
  note: { type: String, default: "" }
}, { timestamps: true });
export default mongoose.model("Movement", movementSchema);
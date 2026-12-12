import mongoose from "mongoose";
const productSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, trim: true, uppercase: true },
  category: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  purchasePrice: { type: Number, required: true, min: 0 },
  salePrice: { type: Number, required: true, min: 0 },
  reorderLevel: { type: Number, default: 5, min: 0 },
  supplier: { type: String, default: "" }
}, { timestamps: true });
productSchema.index({ ownerId: 1, sku: 1 }, { unique: true });
export default mongoose.model("Product", productSchema);
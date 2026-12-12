import Product from "../models/Product.js";
import Movement from "../models/Movement.js";

export const getMovements = async (req, res, next) => {
  try {
    const items = await Movement.find({ ownerId: req.ownerId }).populate("product", "name sku").sort({ createdAt: -1 }).limit(100);
    res.json(items);
  } catch (e) { next(e); }
};
export const createMovement = async (req, res, next) => {
  try {
    const { productId, type, quantity, unitPrice = 0, note = "" } = req.body;
    const amount = Number(quantity);
    if (!productId || !["purchase", "sale", "adjustment"].includes(type) || !Number.isInteger(amount) || amount < 1) {
      return res.status(400).json({ message: "Select a product, movement type and whole quantity greater than zero." });
    }
    const product = await Product.findOne({ _id: productId, ownerId: req.ownerId });
    if (!product) return res.status(404).json({ message: "Product not found." });
    if (type === "sale" && product.quantity < amount) return res.status(400).json({ message: `Only ${product.quantity} units are available.` });
    product.quantity += type === "purchase" ? amount : -amount;
    if (product.quantity < 0) return res.status(400).json({ message: "Stock cannot become negative." });
    await product.save();
    const movement = await Movement.create({
      ownerId: req.ownerId, product: product._id, type, quantity: amount,
      unitPrice: Number(unitPrice) || (type === "sale" ? product.salePrice : product.purchasePrice), note
    });
    res.status(201).json(await movement.populate("product", "name sku"));
  } catch (e) { next(e); }
};
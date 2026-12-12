import Product from "../models/Product.js";
import Movement from "../models/Movement.js";

export const getProducts = async (req, res, next) => {
  try {
    const { search = "", category = "" } = req.query;
    const filter = { ownerId: req.ownerId };
    if (search) filter.$or = [{ name: { $regex: search, $options: "i" } }, { sku: { $regex: search, $options: "i" } }];
    if (category) filter.category = category;
    res.json(await Product.find(filter).sort({ createdAt: -1 }));
  } catch (e) { next(e); }
};
export const createProduct = async (req, res, next) => {
  try {
    const { name, sku, category, quantity = 0, purchasePrice, salePrice, reorderLevel = 5, supplier = "" } = req.body;
    const product = await Product.create({ ownerId: req.ownerId, name, sku, category, quantity, purchasePrice, salePrice, reorderLevel, supplier });
    res.status(201).json(product);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "This SKU already exists in your inventory." });
    if (e.name === "ValidationError") return res.status(400).json({ message: e.message });
    next(e);
  }
};
export const updateProduct = async (req, res, next) => {
  try {
    const allowed = ["name", "sku", "category", "purchasePrice", "salePrice", "reorderLevel", "supplier"];
    const changes = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    const product = await Product.findOneAndUpdate({ _id: req.params.id, ownerId: req.ownerId }, changes, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json(product);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "This SKU already exists." });
    next(e);
  }
};
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, ownerId: req.ownerId });
    if (!product) return res.status(404).json({ message: "Product not found." });
    await Movement.deleteMany({ product: product._id, ownerId: req.ownerId });
    res.json({ message: "Product deleted." });
  } catch (e) { next(e); }
};
export const getDashboard = async (req, res, next) => {
  try {
    const products = await Product.find({ ownerId: req.ownerId });
    const sales = await Movement.find({ ownerId: req.ownerId, type: "sale" });
    res.json({
      totalProducts: products.length,
      totalUnits: products.reduce((sum, p) => sum + p.quantity, 0),
      inventoryValue: products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0),
      lowStock: products.filter(p => p.quantity <= p.reorderLevel).length,
      salesValue: sales.reduce((sum, m) => sum + m.quantity * m.unitPrice, 0)
    });
  } catch (e) { next(e); }
};
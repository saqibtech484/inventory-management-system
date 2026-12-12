import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function protect(req, res, next) {
  try {
    const token = req.cookies?.stockflow_token;
    if (!token) return res.status(401).json({ message: "Please log in first." });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-passwordHash");
    if (!user) return res.status(401).json({ message: "Account not found. Please log in again." });
    req.user = user;
    req.ownerId = user.role === "admin" ? user._id : user.ownerId;
    if (!req.ownerId) return res.status(403).json({ message: "This staff account is not linked to an Admin." });
    next();
  } catch {
    res.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}

export function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admin permission required." });
  next();
}
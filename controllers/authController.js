import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const publicUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role });
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000
});
function setSession(res, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("stockflow_token", token, cookieOptions());
}

export async function setupStatus(_req, res, next) {
  try {
    const exists = await User.exists({ role: "admin" });
    res.json({ setupRequired: !exists });
  } catch (e) { next(e); }
}

export async function setupAdmin(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 8) {
      return res.status(400).json({ message: "Name, valid email and password (at least 8 characters) are required." });
    }
    if (await User.exists({ role: "admin" })) {
      return res.status(403).json({ message: "The first admin is already set up. Ask the admin to create your staff account." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash, role: "admin" });
    setSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "This email is already registered." });
    next(e);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || "").toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }
    setSession(res, user);
    res.json({ user: publicUser(user) });
  } catch (e) { next(e); }
}

export function logout(_req, res) {
  res.clearCookie("stockflow_token", {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", path: "/"
  });
  res.json({ message: "Logged out." });
}

export function me(req, res) { res.json({ user: publicUser(req.user) }); }

export async function createStaff(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 8) {
      return res.status(400).json({ message: "Name, valid email and password (at least 8 characters) are required." });
    }
    const user = await User.create({
      name, email, passwordHash: await bcrypt.hash(password, 12),
      role: "staff", ownerId: req.user._id
    });
    res.status(201).json({ user: publicUser(user) });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "This email is already registered." });
    next(e);
  }
}

export async function listStaff(req, res, next) {
  try {
    const staff = await User.find({ role: "staff", ownerId: req.user._id }).select("name email role createdAt").sort({ createdAt: -1 });
    res.json(staff);
  } catch (e) { next(e); }
}
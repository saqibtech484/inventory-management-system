import { Router } from "express";
import { createMovement, getMovements } from "../controllers/movementController.js";
import { protect } from "../middleware/authMiddleware.js";
const router = Router();
router.use(protect);
router.get("/", getMovements);
router.post("/", createMovement);
export default router;
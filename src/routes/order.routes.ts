
import { Router } from "express";
import { createOrder } from "../controllers/order.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", authenticateUser, createOrder);

export default router;

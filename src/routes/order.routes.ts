import { Router } from "express";
import {
    createOrder,
    getAllOrdersController,
    getOrderByIdController,
    updateOrderStatusController
} from "../controllers/order.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeAdmin } from "../middleware/admin.middleware.js";

const router = Router();

// Create order: Any authenticated user
router.post("/", authenticateUser, createOrder);

// Get all orders: Admin only
router.get("/", authenticateUser, authorizeAdmin, getAllOrdersController);

// Get order by ID: authenticated user
router.get("/:id", authenticateUser, getOrderByIdController);

router.patch(
    "/:id/status",
    authenticateUser,
    authorizeAdmin,
    updateOrderStatusController
);

export default router;
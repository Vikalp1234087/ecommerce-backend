
import { Router } from "express";

import {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
} from "../controllers/product.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";

const router = Router();

// GET all products
router.get("/", getAllProducts);

// GET product by ID
router.get("/:id",authenticateUser, getProductById);

// CREATE product
router.post("/",authenticateUser, createProduct);

// UPDATE product
router.put("/:id",authenticateUser, updateProduct);

// DELETE product
router.delete("/:id",authenticateUser, deleteProduct);

export default router;

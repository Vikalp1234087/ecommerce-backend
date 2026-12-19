
import { Router } from "express";

import {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
} from "../controllers/product.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";
import {authorizeAdmin} from "../middleware/admin.middleware.js"
const router = Router();

// GET all products
router.get("/",authenticateUser, getAllProducts);

// GET product by ID
router.get("/:id",authenticateUser, getProductById);

// CREATE product
router.post("/",authenticateUser,authorizeAdmin, createProduct);

// UPDATE product
router.put("/:id",authenticateUser,authorizeAdmin, updateProduct);

// DELETE product
router.delete("/:id",authenticateUser,authorizeAdmin, deleteProduct);

export default router;

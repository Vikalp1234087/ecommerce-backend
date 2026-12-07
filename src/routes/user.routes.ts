import { Router } from "express";
import {authenticateUser}from "../middleware/auth.middleware.js";
import {loginUser} from "../controllers/user.controller.js";
import { authorizeSelf } from "../middleware/authorization.middleware.js";

import {
    registerUser,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser
} from "../controllers/user.controller.js";

const router = Router();

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected routes
// router.get("/", authenticateUser,authorizeSelf, getAllUsers);
router.get("/:id", authenticateUser,authorizeSelf, getUserById);
router.put("/:id", authenticateUser,authorizeSelf, updateUser);
router.delete("/:id", authenticateUser,authorizeSelf, deleteUser);

export default router;

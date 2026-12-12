import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

export const authorizeAdmin = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (req.user?.role !== "admin") {
        return next(new AppError("Admin access required", 403));
    }

    next();
};
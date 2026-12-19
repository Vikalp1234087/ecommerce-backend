import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";

interface CustomJwtPayload extends JwtPayload {
    userId: number;
    role: "user" | "admin";
}

export const authenticateUser = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            throw new AppError("Authentication required", 401);
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            throw new AppError("Token missing", 401);
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error("JWT_SECRET is not configured");
        }

        const decoded = jwt.verify(token, secret) as CustomJwtPayload | string;

        if (
            typeof decoded === "string" ||
            typeof decoded.userId !== "number" ||
            (decoded.role !== "user" && decoded.role !== "admin")
        ) {
            throw new AppError("Invalid token payload", 401);
        }

        req.user = {
            id: decoded.userId,
            role : decoded.role
        };

        next();

    } catch (error) {
        if (error instanceof AppError) {
            next(error);
            return;
        }

        if (
            error instanceof Error &&
            (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError")
        ) {
            next(new AppError("Invalid or expired token", 401));
            return;
        }

        next(error);
    }
};

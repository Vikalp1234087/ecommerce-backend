
import type { Request, Response, NextFunction } from "express";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

// 1. GET ALL PRODUCTS
export const getAllProducts = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const result = await pool.query(
            "SELECT id, name, price FROM products"
        );

        res.status(200).json({
            products: result.rows
        });

    } catch (error) {
        next(error);
    }
};


// 2. GET PRODUCT BY ID
export const getProductById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = req.params.id;

        const result = await pool.query(
            "SELECT id, name, price FROM products WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            throw new AppError("Product not found", 404);
        }

        res.status(200).json({
            product: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};


// 3. CREATE PRODUCT
export const createProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id, name, price } = req.body;

        if (
            !Number.isInteger(id) ||
            typeof name !== "string" ||
            typeof price !== "number"
        ) {
            return res.status(400).json({
                message: "Valid ID, name and price are required"
            });
        }

        const trimmedName = name.trim();

        if (trimmedName.length === 0 || !Number.isFinite(price) || price < 0) {
            return res.status(400).json({
                message: "Invalid product name or price"
            });
        }

        const result = await pool.query(
            `INSERT INTO products (id, name, price)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [id, trimmedName, price]
        );

        res.status(201).json({
            message: "Product created successfully",
            product: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};


// 4. UPDATE PRODUCT
export const updateProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const productId = req.params.id;
        const { name, price } = req.body;

        if (
            typeof name !== "string" ||
            typeof price !== "number"
        ) {
            return res.status(400).json({
                message: "Name and price are required"
            });
        }

        const trimmedName = name.trim();

        if (
            trimmedName.length === 0 ||
            !Number.isFinite(price) ||
            price < 0
        ) {
            return res.status(400).json({
                message: "Invalid product name or price"
            });
        }

        const result = await pool.query(
            `UPDATE products
             SET name = $1, price = $2
             WHERE id = $3
             RETURNING *`,
            [trimmedName, price, productId]
        );

        if (result.rows.length === 0) {
            throw new AppError("Product not found", 404);
        }

        res.status(200).json({
            message: "Product updated successfully",
            product: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};


// 5. DELETE PRODUCT
export const deleteProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const productId = req.params.id;

        const result = await pool.query(
            `DELETE FROM products
             WHERE id = $1
             RETURNING *`,
            [productId]
        );

        if (result.rows.length === 0) {
            throw new AppError("Product not found", 404);
        }

        res.status(200).json({
            message: "Product deleted successfully",
            product: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};

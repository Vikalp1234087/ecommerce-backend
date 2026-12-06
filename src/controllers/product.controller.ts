
import type { Request, Response, NextFunction } from "express";
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import {getAllProductsService,getProductByIdService,createProductService,updateProductService,deleteProductService} from "../services/product.service.js";

// 1. GET ALL PRODUCTS
export const getAllProducts = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const products = await getAllProductsService();

        res.status(200).json({
            products: products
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

        if (typeof id !== 'string') {
        return res.status(400).json({ error: 'ID must be Valid' });
        }

        const result = await getProductByIdService(id);

        const nonEmpty = result !== null && typeof result === 'object' && Object.keys(result).length > 0;


        if (!nonEmpty) {
            throw new AppError("Product not found", 404);
        }

        res.status(200).json({
            product: result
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

        const result = await createProductService(id,trimmedName,price);

        res.status(201).json({
            message: "Product created successfully",
            product: result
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

        if (typeof productId !== "string") {
            return res.status(400).json({
                message: "ID must be valid"
            });
        }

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


        const result = await updateProductService(productId,trimmedName,price);

         const nonEmpty = result !== null && typeof result === 'object' && Object.keys(result).length > 0;


        if (!nonEmpty) {
            throw new AppError("Product not found", 404);
        }

        console.log(result);

        res.status(200).json({
            message: "Product updated successfully",
            product: result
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

        if(typeof productId !== "string"){
            return res.status(400).json({
                "message": "ID must be valid"
            })
        }

        const result = await deleteProductService(productId);
        

        
         const nonEmpty = result !== null && typeof result === 'object' && Object.keys(result).length > 0;


        if (!nonEmpty) {
            throw new AppError("Product not found", 404);
        }


        res.status(200).json({
            message: "Product deleted successfully",
            product: result
        });

    } catch (error) {
        next(error);
    }
};

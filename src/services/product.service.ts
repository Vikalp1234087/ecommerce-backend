
import { pool } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

// 1. GET ALL PRODUCTS
export const getAllProductsService = async () => {
    const result = await pool.query(
        "SELECT id, name, price FROM products"
    );

    return result.rows;
};


// 2. GET PRODUCT BY ID
export const getProductByIdService = async (id: string) => {
    const result = await pool.query(
        "SELECT id, name, price FROM products WHERE id = $1",
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError("Product not found", 404);
    }

    return result.rows[0];
};


// 3. CREATE PRODUCT
export const createProductService = async (
    id: number,
    name: string,
    price: number
) => {
    const result = await pool.query(
        `INSERT INTO products (id, name, price)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [id, name, price]
    );

    return result.rows[0];
};


// 4. UPDATE PRODUCT
export const updateProductService = async (
    id: string,
    name: string,
    price: number
) => {
    const result = await pool.query(
        `UPDATE products
         SET name = $1, price = $2
         WHERE id = $3
         RETURNING *`,
        [name, price, id]
    );

    if (result.rows.length === 0) {
        throw new AppError("Product not found", 404);
    }

    return result.rows[0];
};


// 5. DELETE PRODUCT
export const deleteProductService = async (id: string) => {
    const result = await pool.query(
        `DELETE FROM products
         WHERE id = $1
         RETURNING *`,
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError("Product not found", 404);
    }

    return result.rows[0];
};

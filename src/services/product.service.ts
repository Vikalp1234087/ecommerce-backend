import { prisma } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

// 1. GET ALL PRODUCTS
export const getAllProductsService = async () => {
    return prisma.products.findMany({
        select: { id: true, name: true, price: true },
        orderBy: { id: "asc" }
    });
};


// 2. GET PRODUCT BY ID
export const getProductByIdService = async (id: string) => {
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
        throw new AppError("Invalid product ID", 400);
    }

    const product = await prisma.products.findUnique({
        where: { id: productId },
        select: { id: true, name: true, price: true }
    });

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    return product;
};


// 3. CREATE PRODUCT
export const createProductService = async (
    id: number,
    name: string,
    price: number
) => {
    return prisma.products.create({
        data: { id, name, price }
    });
};


// 4. UPDATE PRODUCT
export const updateProductService = async (
    id: string,
    name: string,
    price: number
) => {
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
        throw new AppError("Invalid product ID", 400);
    }

    try {
        return await prisma.products.update({
            where: { id: productId },
            data: { name, price }
        });
    } catch {
        throw new AppError("Product not found", 404);
    }
};


// 5. DELETE PRODUCT
export const deleteProductService = async (id: string) => {
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
        throw new AppError("Invalid product ID", 400);
    }

    try {
        return await prisma.products.delete({
            where: { id: productId }
        });
    } catch {
        throw new AppError("Product not found", 404);
    }
};

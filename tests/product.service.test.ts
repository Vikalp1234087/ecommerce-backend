import { beforeEach, describe, expect, it, vi } from "vitest";

const { products } = vi.hoisted(() => ({
    products: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn()
    }
}));

vi.mock("../src/config/db.js", () => ({
    prisma: { products }
}));

import {
    getAllProductsService,
    getProductByIdService,
    createProductService,
    updateProductService,
    deleteProductService
} from "../src/services/product.service.js";

describe("product Prisma services", () => {
    beforeEach(() => vi.clearAllMocks());

    it("gets all products", async () => {
        products.findMany.mockResolvedValue([{ id: 1, name: "Phone", price: 100 }]);
        await expect(getAllProductsService()).resolves.toEqual([
            { id: 1, name: "Phone", price: 100 }
        ]);
    });

    it("gets a product by ID", async () => {
        products.findUnique.mockResolvedValue({ id: 1, name: "Phone", price: 100 });
        await expect(getProductByIdService("1")).resolves.toEqual({ id: 1, name: "Phone", price: 100 });
    });

    it("throws 404 when a product does not exist", async () => {
        products.findUnique.mockResolvedValue(null);
        await expect(getProductByIdService("999")).rejects.toMatchObject({ statusCode: 404 });
    });

    it("creates a product", async () => {
        const product = { id: 1, name: "Phone", price: 100 };
        products.create.mockResolvedValue(product);
        await expect(createProductService(1, "Phone", 100)).resolves.toEqual(product);
    });

    it("updates a product", async () => {
        const product = { id: 1, name: "Laptop", price: 200 };
        products.update.mockResolvedValue(product);
        await expect(updateProductService("1", "Laptop", 200)).resolves.toEqual(product);
    });

    it("throws 404 when updating a missing product", async () => {
        products.update.mockRejectedValue(new Error("Not found"));
        await expect(updateProductService("999", "Laptop", 200)).rejects.toMatchObject({ statusCode: 404 });
    });

    it("deletes a product", async () => {
        const product = { id: 1, name: "Phone", price: 100 };
        products.delete.mockResolvedValue(product);
        await expect(deleteProductService("1")).resolves.toEqual(product);
    });

    it("throws 404 when deleting a missing product", async () => {
        products.delete.mockRejectedValue(new Error("Not found"));
        await expect(deleteProductService("999")).rejects.toMatchObject({ statusCode: 404 });
    });
});

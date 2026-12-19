import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/db.js", () => ({
    pool: {
        query: vi.fn()
    }
}));

import { pool } from "../src/config/db.js";
import {
    getAllProductsService,
    getProductByIdService,
    createProductService,
    updateProductService,
    deleteProductService
} from "../src/services/product.service.js";

const mockedQuery = vi.mocked(pool.query);

describe("product services", () => {
    beforeEach(() => mockedQuery.mockReset());

    it("gets all products", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 1, name: "Phone", price: 100 }] } as never);
        await expect(getAllProductsService()).resolves.toEqual([
            { id: 1, name: "Phone", price: 100 }
        ]);
    });

    it("gets a product by ID", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 1, name: "Phone", price: 100 }] } as never);
        await expect(getProductByIdService("1")).resolves.toEqual({ id: 1, name: "Phone", price: 100 });
    });

    it("throws 404 when a product does not exist", async () => {
        mockedQuery.mockResolvedValue({ rows: [] } as never);
        await expect(getProductByIdService("999")).rejects.toMatchObject({ statusCode: 404 });
    });

    it("creates a product", async () => {
        const product = { id: 1, name: "Phone", price: 100 };
        mockedQuery.mockResolvedValue({ rows: [product] } as never);
        await expect(createProductService(1, "Phone", 100)).resolves.toEqual(product);
    });

    it("updates a product", async () => {
        const product = { id: 1, name: "Laptop", price: 200 };
        mockedQuery.mockResolvedValue({ rows: [product] } as never);
        await expect(updateProductService("1", "Laptop", 200)).resolves.toEqual(product);
    });

    it("throws 404 when updating a missing product", async () => {
        mockedQuery.mockResolvedValue({ rows: [] } as never);
        await expect(updateProductService("999", "Laptop", 200)).rejects.toMatchObject({ statusCode: 404 });
    });

    it("deletes a product", async () => {
        const product = { id: 1, name: "Phone", price: 100 };
        mockedQuery.mockResolvedValue({ rows: [product] } as never);
        await expect(deleteProductService("1")).resolves.toEqual(product);
    });

    it("throws 404 when deleting a missing product", async () => {
        mockedQuery.mockResolvedValue({ rows: [] } as never);
        await expect(deleteProductService("999")).rejects.toMatchObject({ statusCode: 404 });
    });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const decimal = (value: string) => ({
    toFixed: (digits = 2) => Number(value).toFixed(digits)
});

const { orders, transaction } = vi.hoisted(() => ({
    orders: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn()
    },
    transaction: vi.fn()
}));

vi.mock("../src/config/db.js", () => ({
    prisma: {
        orders,
        $transaction: transaction
    }
}));

import {
    createOrderService,
    getAllOrdersService,
    getOrderByIdService,
    updateOrderStatusService
} from "../src/services/order.service.js";

describe("order Prisma services", () => {
    beforeEach(() => vi.clearAllMocks());

    it("rejects an empty order", async () => {
        await expect(createOrderService(7, [])).rejects.toMatchObject({ statusCode: 400 });
    });

    it("rejects invalid item quantities", async () => {
        await expect(createOrderService(7, [{ product_id: 1, quantity: 0 }])).rejects.toMatchObject({ statusCode: 400 });
    });

    it("creates an order within a transaction", async () => {
        const tx = {
            products: {
                findUnique: vi.fn().mockResolvedValue({ id: 1, price: decimal("100.00") })
            },
            orders: {
                create: vi.fn().mockResolvedValue({ id: 5, user_id: 7, amount: decimal("100.00") })
            }
        };

        transaction.mockImplementation(async (callback: (client: typeof tx) => unknown) => callback(tx));

        await expect(createOrderService(7, [{ product_id: 1, quantity: 1 }])).resolves.toMatchObject({ id: 5 });
    });

    it("returns 404 when a transaction product is missing", async () => {
        const tx = {
            products: {
                findUnique: vi.fn().mockResolvedValue(null)
            },
            orders: { create: vi.fn() }
        };

        transaction.mockImplementation(async (callback: (client: typeof tx) => unknown) => callback(tx));

        await expect(createOrderService(7, [{ product_id: 999, quantity: 1 }])).rejects.toMatchObject({ statusCode: 404 });
    });

    it("admin gets all orders for every user", async () => {
        orders.findMany.mockResolvedValue([
            {
                id: 5,
                user_id: 7,
                amount: decimal("100.00"),
                order_items: [{ product_id: 1, quantity: 1, price: decimal("100.00"), products: { name: "Phone" } }]
            },
            {
                id: 6,
                user_id: 4,
                amount: decimal("200.00"),
                order_items: [{ product_id: 2, quantity: 1, price: decimal("200.00"), products: { name: "Laptop" } }]
            }
        ]);

        const result = await getAllOrdersService();

        expect(result).toHaveLength(2);
        expect(result.map((order) => order.userId)).toEqual([7, 4]);
    });

    it("admin can read an order belonging to another user", async () => {
        orders.findFirst.mockResolvedValue({
            id: 5,
            user_id: 4,
            amount: decimal("100.00"),
            order_items: [{ product_id: 1, quantity: 1, price: decimal("100.00"), products: { name: "Phone" } }]
        });

        const order = await getOrderByIdService("5", 7, "admin");

        expect(order).toMatchObject({ id: 5, userId: 4 });
        expect(orders.findFirst).toHaveBeenCalledWith(expect.objectContaining({
            where: { id: 5 }
        }));
    });

    it("normal user can read their own order", async () => {
        orders.findFirst.mockResolvedValue({
            id: 5,
            user_id: 7,
            amount: decimal("100.00"),
            order_items: [{ product_id: 1, quantity: 1, price: decimal("100.00"), products: { name: "Phone" } }]
        });

        const order = await getOrderByIdService("5", 7, "user");

        expect(order).toMatchObject({ id: 5, userId: 7 });
        expect(orders.findFirst).toHaveBeenCalledWith(expect.objectContaining({
            where: { id: 5, user_id: 7 }
        }));
    });

    it("normal user cannot read another user's order", async () => {
        orders.findFirst.mockResolvedValue(null);
        await expect(getOrderByIdService("5", 7, "user")).resolves.toBeNull();
    });

    it("allows pending to confirmed transition", async () => {
        orders.findUnique.mockResolvedValue({ id: 5, status: "pending" });
        orders.update.mockResolvedValue({ id: 5, status: "confirmed" });

        await expect(updateOrderStatusService(5, "confirmed")).resolves.toEqual({ id: 5, status: "confirmed" });
    });

    it("rejects an invalid status transition", async () => {
        orders.findUnique.mockResolvedValue({ id: 5, status: "delivered" });

        await expect(updateOrderStatusService(5, "confirmed")).rejects.toMatchObject({ statusCode: 400 });
    });

    it("throws 404 for a missing order status update", async () => {
        orders.findUnique.mockResolvedValue(null);
        await expect(updateOrderStatusService(999, "confirmed")).rejects.toMatchObject({ statusCode: 404 });
    });
});

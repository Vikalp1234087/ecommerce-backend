import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/db.js", () => ({
    pool: {
        query: vi.fn(),
        connect: vi.fn()
    }
}));

import { pool } from "../src/config/db.js";
import {
    createOrderService,
    getAllOrdersService,
    getOrderByIdService,
    updateOrderStatusService
} from "../src/services/order.service.js";

const mockedQuery = vi.mocked(pool.query);
const mockedConnect = vi.mocked(pool.connect);

describe("order services", () => {
    beforeEach(() => {
        mockedQuery.mockReset();
        mockedConnect.mockReset();
    });

    it("rejects an empty order", async () => {
        await expect(createOrderService(7, [])).rejects.toMatchObject({ statusCode: 400 });
    });

    it("rejects invalid item quantities", async () => {
        await expect(createOrderService(7, [{ product_id: 1, quantity: 0 }])).rejects.toMatchObject({ statusCode: 400 });
    });

    it("creates an order and commits the transaction", async () => {
        const client = {
            query: vi.fn()
                .mockResolvedValueOnce({ rows: [] })
                .mockResolvedValueOnce({ rows: [{ id: 1, price: "100.00" }] })
                .mockResolvedValueOnce({ rows: [{ id: 5, user_id: 7, amount: "100.00" }] })
                .mockResolvedValueOnce({ rows: [] })
                .mockResolvedValueOnce({ rows: [] }),
            release: vi.fn()
        };
        mockedConnect.mockResolvedValue(client as never);

        await expect(createOrderService(7, [{ product_id: 1, quantity: 1 }])).resolves.toMatchObject({ id: 5 });
        expect(client.query).toHaveBeenCalledWith("COMMIT");
        expect(client.release).toHaveBeenCalled();
    });

    it("rolls back the transaction when an item is missing", async () => {
        const client = {
            query: vi.fn()
                .mockResolvedValueOnce({ rows: [] })
                .mockResolvedValueOnce({ rows: [] }),
            release: vi.fn()
        };
        mockedConnect.mockResolvedValue(client as never);

        await expect(createOrderService(7, [{ product_id: 999, quantity: 1 }])).rejects.toMatchObject({ statusCode: 404 });
        expect(client.query).toHaveBeenCalledWith("ROLLBACK");
        expect(client.release).toHaveBeenCalled();
    });

    it("admin gets all orders for every user", async () => {
        mockedQuery.mockResolvedValue({ rows: [
            {
                order_id: 5,
                user_id: 7,
                amount: "100.00",
                product_id: 1,
                product_name: "Phone",
                quantity: 1,
                purchase_price: "100.00"
            },
            {
                order_id: 6,
                user_id: 4,
                amount: "200.00",
                product_id: 2,
                product_name: "Laptop",
                quantity: 1,
                purchase_price: "200.00"
            }
        ] } as never);

        const orders = await getAllOrdersService();

        expect(orders).toHaveLength(2);
        expect(orders.map((order) => order.userId)).toEqual([7, 4]);
    });

    it("allows an admin to get an order by ID", async () => {
        mockedQuery.mockResolvedValue({ rows: [{
            order_id: 5,
            user_id: 4,
            amount: "100.00",
            product_id: 1,
            product_name: "Phone",
            quantity: 1,
            purchase_price: "100.00"
        }] } as never);

        await expect(getOrderByIdService("5", 7, "admin")).resolves.toMatchObject({ id: 5, userId: 4 });
    });

    it("admin can read an order belonging to another user", async () => {
        mockedQuery.mockResolvedValue({ rows: [{
            order_id: 5,
            user_id: 4,
            amount: "100.00",
            product_id: 1,
            product_name: "Phone",
            quantity: 1,
            purchase_price: "100.00"
        }] } as never);

        const order = await getOrderByIdService("5", 7, "admin");

        expect(order).toMatchObject({ id: 5, userId: 4 });
        expect(mockedQuery).toHaveBeenCalledWith(
            expect.not.stringContaining("AND orders.user_id = $2"),
            ["5"]
        );
    });

    it("normal user can read their own order", async () => {
        mockedQuery.mockResolvedValue({ rows: [{
            order_id: 5,
            user_id: 7,
            amount: "100.00",
            product_id: 1,
            product_name: "Phone",
            quantity: 1,
            purchase_price: "100.00"
        }] } as never);

        const order = await getOrderByIdService("5", 7, "user");

        expect(order).toMatchObject({ id: 5, userId: 7 });
        expect(mockedQuery).toHaveBeenCalledWith(
            expect.stringContaining("AND orders.user_id = $2"),
            ["5", 7]
        );
    });

    it("normal user cannot read another user's order", async () => {
        mockedQuery.mockResolvedValue({ rows: [] } as never);

        await expect(getOrderByIdService("5", 7, "user")).resolves.toBeNull();
    });

    it("allows pending to confirmed transition", async () => {
        mockedQuery
            .mockResolvedValueOnce({ rows: [{ id: 5, status: "pending" }] } as never)
            .mockResolvedValueOnce({ rows: [{ id: 5, status: "confirmed" }] } as never);

        await expect(updateOrderStatusService(5, "confirmed")).resolves.toEqual({ id: 5, status: "confirmed" });
    });

    it("rejects an invalid status transition", async () => {
        mockedQuery.mockResolvedValueOnce({ rows: [{ id: 5, status: "delivered" }] } as never);

        await expect(updateOrderStatusService(5, "confirmed")).rejects.toMatchObject({ statusCode: 400 });
    });

    it("throws 404 for a missing order status update", async () => {
        mockedQuery.mockResolvedValueOnce({ rows: [] } as never);
        await expect(updateOrderStatusService(999, "confirmed")).rejects.toMatchObject({ statusCode: 404 });
    });
});

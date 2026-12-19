import { AppError } from "../utils/AppError.js";
import { prisma } from "../config/db.js";


interface OrderItemInput {
    product_id : number,
    quantity : number
}

export const createOrderService = async (
    userId: number,
    items: OrderItemInput[]
)=> {

    if (!Array.isArray(items) || items.length === 0) {
        throw new AppError("Order must contain at least one item", 400);
    }

    for (const item of items) {
        if (
            !Number.isInteger(item.product_id) ||
            item.product_id <= 0 ||
            !Number.isInteger(item.quantity) ||
            item.quantity <= 0
        ) {
            throw new AppError("Invalid product ID or quantity", 400);
        }
    }

    return prisma.$transaction(async (tx) => {
        let totalPaise = 0;
        const purchasedItems: Array<{
            product_id: number;
            quantity: number;
            price: number;
        }> = [];

        for (const item of items) {
            const product = await tx.products.findUnique({
                where: { id: item.product_id },
                select: { id: true, price: true }
            });

            if (!product) {
                throw new AppError(`Product ${item.product_id} not found`, 404);
            }

            const priceInPaise = Math.round(Number(product.price) * 100);
            totalPaise += priceInPaise * item.quantity;
            purchasedItems.push({
                product_id: product.id,
                quantity: item.quantity,
                price: Number(product.price)
            });
        }

        const totalAmount = (totalPaise / 100).toFixed(2);

        return tx.orders.create({
            data: {
                user_id: userId,
                amount: totalAmount,
                order_items: {
                    create: purchasedItems.map((item) => ({
                        product_id: item.product_id,
                        quantity: item.quantity,
                        price: item.price
                    }))
                }
            }
        });
    });
}

export const getAllOrdersService = async () => {
    const orders = await prisma.orders.findMany({
        include: {
            order_items: {
                include: { products: true }
            }
        },
        orderBy: { id: "desc" }
    });

    return orders.map((order) => ({
        orderId: order.id,
        userId: order.user_id,
        amount: order.amount.toFixed(2),
        items: order.order_items.map((item) => ({
            productId: item.product_id,
            productName: item.products.name,
            quantity: item.quantity,
            price: item.price.toFixed(2)
        }))
    }));
}

export const getOrderByIdService = async (
    orderId: string,
    userId: number,
    role: "user" | "admin"
) => {
    const numericOrderId = Number(orderId);

    if (!Number.isInteger(numericOrderId) || numericOrderId <= 0) {
        return null;
    }

    const order = await prisma.orders.findFirst({
        where: role === "admin"
            ? { id: numericOrderId }
            : { id: numericOrderId, user_id: userId },
        include: {
            order_items: {
                include: { products: true }
            }
        }
    });

    if (!order) {
        return null;
    }

    return {
        id: order.id,
        userId: order.user_id,
        amount: order.amount.toFixed(2),
        items: order.order_items.map((item) => ({
            productId: item.product_id,
            productName: item.products.name,
            quantity: item.quantity,
            price: item.price.toFixed(2)
        }))
    };
}

type OrderStatus =
    | "pending"
    | "confirmed"
    | "shipped"
    | "delivered"
    | "cancelled";

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: []
};

export const updateOrderStatusService = async (
    orderId: number,
    newStatus: OrderStatus
) => {
    const order = await prisma.orders.findUnique({
        where: { id: orderId },
        select: { id: true, status: true }
    });

    if (!order) {
        throw new AppError("Order not found", 404);
    }

    const currentStatus = order.status as OrderStatus;

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
        throw new AppError(
            `Cannot change order status from ${currentStatus} to ${newStatus}`,
            400
        );
    }

    return prisma.orders.update({
        where: { id: orderId },
        data: { status: newStatus }
    });
};

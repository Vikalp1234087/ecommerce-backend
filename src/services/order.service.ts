import {AppError} from "../utils/AppError.js";
import {pool} from "../config/db.js";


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

    const client = await pool.connect();

    let transactionStarted = false;
    
    try {

        await client.query("BEGIN");
        transactionStarted = true;

        let totalPaise = 0;
        const purchasedItems = [];

        for(const item of items){

            

            const productResult = await client.query(
                `SELECT id, price
                 FROM products
                 WHERE id = $1`,
                [item.product_id]
            );

            if (productResult.rows.length === 0) {
                throw new AppError(
                    `Product ${item.product_id} not found`,
                    404
                );
            }

            const product = productResult.rows[0];

            const priceInPaise = Math.round(
                Number(product.price) * 100
            );

            totalPaise += priceInPaise * item.quantity;

            purchasedItems.push({
                product_id: product.id,
                quantity: item.quantity,
                price: product.price
            });


        }

        // Convert total paise back to rupees
        const totalAmount = (totalPaise / 100).toFixed(2);

        // Create order
        const orderResult = await client.query(
            `INSERT INTO orders (user_id, amount)
             VALUES ($1, $2)
             RETURNING *`,
            [userId, totalAmount]
        );

        const order = orderResult.rows[0];

        // Insert individual order items
        for (const item of purchasedItems) {

            await client.query(
                `INSERT INTO order_items
                 (order_id, product_id, quantity, price)
                 VALUES ($1, $2, $3, $4)`,
                [
                    order.id,
                    item.product_id,
                    item.quantity,
                    item.price
                ]
            );
        }

        // Save all changes
        await client.query("COMMIT");
        transactionStarted = false;

        return order;

    }catch(error){
        if (transactionStarted) {
            await client.query("ROLLBACK");
        }

        throw error;

    }finally {
        client.release();
    }

}

interface OrderRow {
    order_id: number;
    user_id: number;
    amount: string;
    product_id: number;
    product_name: string;
    quantity: number;
    purchase_price: string;
}

export const getAllOrdersService = async () => {
    const result = await pool.query<OrderRow>(
        `SELECT
            orders.id AS order_id,
            orders.user_id,
            orders.amount,
            products.id AS product_id,
            products.name AS product_name,
            order_items.quantity,
            order_items.price AS purchase_price
        FROM orders
        JOIN order_items
            ON orders.id = order_items.order_id
        JOIN products
            ON order_items.product_id = products.id
        ORDER BY orders.id DESC`
    );

    const orders = new Map<number, {
        orderId: number;
        userId: number;
        amount: string;
        items: {
            productId: number;
            productName: string;
            quantity: number;
            price: string;
        }[];
    }>();

    for (const row of result.rows) {
        if (!orders.has(row.order_id)) {
            orders.set(row.order_id, {
                orderId: row.order_id,
                userId: row.user_id,
                amount: row.amount,
                items: []
            });
        }

        orders.get(row.order_id)!.items.push({
            productId: row.product_id,
            productName: row.product_name,
            quantity: row.quantity,
            price: row.purchase_price
        });
    }

    return Array.from(orders.values());
};

const getOrderByIdService = async (
    orderId: string,
    userId: number,
    role: "user" | "admin"
) => {
        const result = await pool.query<OrderRow>(
            `SELECT
            orders.id AS order_id,
            orders.user_id,
            orders.amount,
            products.id AS product_id,
            products.name AS product_name,
            order_items.quantity,
            order_items.price AS purchase_price
        FROM orders
        JOIN order_items
            ON orders.id = order_items.order_id
        JOIN products
            ON order_items.product_id = products.id
        WHERE orders.id = $1
        ${role === "admin" ? "" : "AND orders.user_id = $2"}`,
            role === "admin" ? [orderId] : [orderId, userId]

        );
        if(result.rows.length === 0){
            return null;
        }


        const firstRow = result.rows[0];

        if (!firstRow) {
            return null;
        }

        const order = {
            id: firstRow.order_id,
            userId: firstRow.user_id,
            amount: firstRow.amount,
            items: result.rows.map((row: OrderRow) => ({
                productId: row.product_id,
                productName: row.product_name,
                quantity: row.quantity,
                price: row.purchase_price
            }))
        
    };
    return order;
}

export { getOrderByIdService };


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
    // Check whether the order exists and get its current status
    const result = await pool.query(
        `SELECT id, status
         FROM orders
         WHERE id = $1`,
        [orderId]
    );

    if (result.rows.length === 0) {
        throw new AppError("Order not found", 404);
    }

    const orderRow = result.rows[0];

    if (!orderRow) {
        throw new AppError("Order not found", 404);
    }

    const currentStatus = orderRow.status as OrderStatus;

    // Check whether this transition is allowed
    if (!allowedTransitions[currentStatus].includes(newStatus)) {
        throw new AppError(
            `Cannot change order status from ${currentStatus} to ${newStatus}`,
            400
        );
    }

    // Update the order status
    const updatedOrder = await pool.query(
        `UPDATE orders
         SET status = $1
         WHERE id = $2
         RETURNING *`,
        [newStatus, orderId]
    );

    return updatedOrder.rows[0];
};

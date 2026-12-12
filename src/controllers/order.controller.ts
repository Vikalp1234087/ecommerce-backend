import type { Request, Response, NextFunction } from "express";
import { createOrderService } from "../services/order.service.js";
import { AppError} from "../utils/AppError.js"
import {getAllOrdersService,getOrderByIdService} from "../services/order.service.js"

export const createOrder = async (
    req:Request,
    res:Response,
    next:NextFunction
) => {

    try{

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }


        const userId= req.user.id;
        const { items } = req.body;

        const normalizedItems = Array.isArray(items)
            ? items.map((item: { productId?: number; product_id?: number; quantity: number }) => ({
                product_id: item.productId ?? item.product_id,
                quantity: item.quantity
            }))
            : items;

        const order = await createOrderService(userId, normalizedItems);

        res.status(201).json({
            message: "Order created successfully",
            order
        });

    }catch(error){
        next(error);
    }

}


export const getAllOrdersController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.user!.id;

        const orders = await getAllOrdersService(userId);

        res.status(200).json({
            message: "Orders fetched successfully",
            orders
        });
    } catch (error) {
        next(error);
    }
};




export const getOrderByIdController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
       
        const userId = req.user!.id;

        const orderId = req.params.id;

        if (
            typeof orderId !== "string" ||
            !/^\d+$/.test(orderId) ||
            Number(orderId) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        const order = await getOrderByIdService(
            orderId,
            userId
        );

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        return res.status(200).json({
            message: "Order fetched successfully",
            order
        });

    } catch (error) {
        next(error);
    }
};

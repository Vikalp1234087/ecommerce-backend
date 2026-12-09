import type { Request, Response, NextFunction } from "express";
import { createOrderService } from "../services/order.service.js";
import { AppError} from "../utils/AppError.js"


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

        const order = await createOrderService(userId, items);

        res.status(201).json({
            message: "Order created successfully",
            order
        });

    }catch(error){
        next(error);
    }

}
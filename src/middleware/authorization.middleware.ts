import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

export const authorizeSelf = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try{

        const loggedInUserId = req.user?.id;
        const requestedUserId = req.params.id;

        if(!loggedInUserId){
            throw new AppError("Authentication required", 401);
        }

        if (
            typeof requestedUserId !== "string" ||
            !/^[1-9]\d*$/.test(requestedUserId)
        ) {
            throw new AppError("Invalid User ID", 400);
        }

        if(loggedInUserId !== Number(requestedUserId)){
            throw new AppError(
                "You are not authorized to access this resource",
                403
            );
        }
        next();

    }catch(error){
        next(error);

    }
}
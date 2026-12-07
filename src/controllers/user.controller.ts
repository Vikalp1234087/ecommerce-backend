
import type { Request, Response, NextFunction } from "express";
import { registerUserService,getAllUsersService,getUserByIdService ,updateUserService,
    deleteUserService} from "../services/user.service.js";
import {AppError} from "../utils/AppError.js"
import { loginUserService } from "../services/user.service.js";


export const registerUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, email, password } = req.body;

        // Basic input validation
        if (!name || !email || !password) {
            throw new AppError("All fields are required", 400);
        }

        const user = await registerUserService(
            name,
            email,
            password
        );

        console.log("the user is in controller now",user);

        res.status(201).json({
            message: "User registered successfully",
            user
        });

    } catch (error) {
        next(error);
    }
};


export const getAllUsers = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const users = await getAllUsersService();

        res.status(200).json({
            message: "Users fetched successfully",
            count: users.length,
            users: users
        });

    } catch (error) {
        next(error);
    }
};


export const getUserById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;

        if(typeof id !== "string"){
            throw new AppError("User Id is Req",400);
        }
        if (!id || !/^[1-9]\d*$/.test(id)) {
            throw new AppError("Invalid User ID", 400);
        }

        const user = await getUserByIdService(id);

        res.status(200).json({
            message: "User fetched successfully",
            user
        });

    } catch (error) {
        next(error);
    }
};


export const updateUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;
        const { name, email } = req.body;

        if (!name || !email) {
            throw new AppError("Name and email are required", 400);
        }
        if(typeof id !== "string"){
            throw new AppError("User Id is Req",400);
        }
        if (!id || !/^[1-9]\d*$/.test(id)) {
            throw new AppError("Invalid User ID", 400);
        }

        const user = await updateUserService(id, name, email);

        res.status(200).json({
            message: "User updated successfully",
            user
        });

    } catch (error) {
        next(error);
    }
};



export const deleteUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;
        if(typeof id !== "string"){
            throw new AppError("User Id is Req",400);
        }
        if (!id || !/^[1-9]\d*$/.test(id)) {
            throw new AppError("Invalid User ID", 400);
        }

        const user = await deleteUserService(id);

        res.status(200).json({
            message: "User deleted successfully",
            user
        });

    } catch (error) {
        next(error);
    }
};



export const loginUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            throw new AppError(
                "Email and password are required",
                400
            );
        }

        // Call login service
        const result = await loginUserService(email, password);

        res.status(200).json({
            message: "Login successful",
            user: result.user,
            token: result.token
        });

    } catch (error) {
        next(error);
    }
};

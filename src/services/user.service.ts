import { prisma } from "../config/db.js";
import bcrypt from "bcrypt";
import { AppError } from "../utils/AppError.js";
import jwt from "jsonwebtoken";

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    created_at: true
} as const;

export const registerUserService = async (
    name: string,
    email: string,
    password: string
) => {
    const existingUser = await prisma.users.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw new AppError("Email already registered", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    return prisma.users.create({
        data: { name, email, password: hashedPassword },
        select: publicUserSelect
    });
};

export const getAllUsersService = async () => {
    return prisma.users.findMany({
        select: publicUserSelect,
        orderBy: { id: "asc" }
    });
};

export const getUserByIdService = async (id: string) => {
    const userId = Number(id);

    if (!Number.isInteger(userId) || userId <= 0) {
        throw new AppError("Invalid user ID", 400);
    }

    const user = await prisma.users.findUnique({
        where: { id: userId },
        select: publicUserSelect
    });

    if (!user) {
        throw new AppError("User not found", 404);
    }

    return user;
};

export const updateUserService = async (
    id: string,
    name: string,
    email: string
) => {
    const userId = Number(id);

    if (!Number.isInteger(userId) || userId <= 0) {
        throw new AppError("Invalid user ID", 400);
    }

    try {
        return await prisma.users.update({
            where: { id: userId },
            data: { name, email },
            select: publicUserSelect
        });
    } catch {
        throw new AppError("User not found", 404);
    }
};

export const deleteUserService = async (id: string) => {
    const userId = Number(id);

    if (!Number.isInteger(userId) || userId <= 0) {
        throw new AppError("Invalid user ID", 400);
    }

    try {
        return await prisma.users.delete({
            where: { id: userId },
            select: { id: true, name: true, email: true }
        });
    } catch {
        throw new AppError("User not found", 404);
    }
};

export const loginUserService = async (
    email: string,
    password: string
) => {
    const user = await prisma.users.findUnique({
        where: { email },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            role: true
        }
    });

    if (!user) {
        throw new AppError("Invalid email or password", 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
        { userId: user.id, role: user.role },
        secret,
        { expiresIn: "1d" }
    );

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        },
        token
    };
};
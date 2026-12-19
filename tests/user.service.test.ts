import { beforeEach, describe, expect, it, vi } from "vitest";

const { users } = vi.hoisted(() => ({
    users: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn()
    }
}));

vi.mock("../src/config/db.js", () => ({
    prisma: { users }
}));

vi.mock("bcrypt", () => ({
    default: {
        hash: vi.fn(),
        compare: vi.fn()
    }
}));

vi.mock("jsonwebtoken", () => ({
    default: { sign: vi.fn() }
}));

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
    registerUserService,
    getAllUsersService,
    getUserByIdService,
    updateUserService,
    deleteUserService,
    loginUserService
} from "../src/services/user.service.js";

const mockedHash = vi.mocked(bcrypt.hash);
const mockedCompare = vi.mocked(bcrypt.compare);
const mockedSign = vi.mocked(jwt.sign);

describe("user Prisma services", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env.JWT_SECRET = "test-secret";
    });

    it("registers a new user", async () => {
        users.findUnique.mockResolvedValue(null);
        users.create.mockResolvedValue({ id: 7, name: "Test", email: "test@example.com" });
        mockedHash.mockResolvedValue("hashed-password" as never);

        await expect(registerUserService("Test", "test@example.com", "password")).resolves.toMatchObject({ id: 7 });
        expect(mockedHash).toHaveBeenCalledWith("password", 10);
    });

    it("rejects duplicate email registration", async () => {
        users.findUnique.mockResolvedValue({ id: 7 });
        await expect(registerUserService("Test", "test@example.com", "password")).rejects.toMatchObject({ statusCode: 409 });
    });

    it("gets all users", async () => {
        users.findMany.mockResolvedValue([{ id: 7, name: "Test" }]);
        await expect(getAllUsersService()).resolves.toEqual([{ id: 7, name: "Test" }]);
    });

    it("gets a user by ID", async () => {
        users.findUnique.mockResolvedValue({ id: 7, name: "Test" });
        await expect(getUserByIdService("7")).resolves.toEqual({ id: 7, name: "Test" });
    });

    it("throws 404 for missing user", async () => {
        users.findUnique.mockResolvedValue(null);
        await expect(getUserByIdService("999")).rejects.toMatchObject({ statusCode: 404 });
    });

    it("updates a user", async () => {
        users.update.mockResolvedValue({ id: 7, name: "Updated", email: "test@example.com" });
        await expect(updateUserService("7", "Updated", "test@example.com")).resolves.toMatchObject({ name: "Updated" });
    });

    it("deletes a user", async () => {
        users.delete.mockResolvedValue({ id: 7, name: "Test", email: "test@example.com" });
        await expect(deleteUserService("7")).resolves.toMatchObject({ id: 7 });
    });

    it("logs in a user and returns a JWT", async () => {
        users.findUnique.mockResolvedValue({ id: 7, name: "Test", email: "test@example.com", password: "hash", role: "admin" });
        mockedCompare.mockResolvedValue(true as never);
        mockedSign.mockReturnValue("signed-token" as never);

        await expect(loginUserService("test@example.com", "password")).resolves.toEqual({
            user: { id: 7, name: "Test", email: "test@example.com", role: "admin" },
            token: "signed-token"
        });
    });

    it("rejects invalid login password", async () => {
        users.findUnique.mockResolvedValue({ id: 7, password: "hash", role: "user" });
        mockedCompare.mockResolvedValue(false as never);

        await expect(loginUserService("test@example.com", "wrong")).rejects.toMatchObject({ statusCode: 401 });
    });
});

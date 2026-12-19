import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/db.js", () => ({
    pool: { query: vi.fn() }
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
import { pool } from "../src/config/db.js";
import {
    registerUserService,
    getAllUsersService,
    getUserByIdService,
    updateUserService,
    deleteUserService,
    loginUserService
} from "../src/services/user.service.js";

const mockedQuery = vi.mocked(pool.query);
const mockedHash = vi.mocked(bcrypt.hash);
const mockedCompare = vi.mocked(bcrypt.compare);
const mockedSign = vi.mocked(jwt.sign);

describe("user services", () => {
    beforeEach(() => {
        mockedQuery.mockReset();
        mockedHash.mockReset();
        mockedCompare.mockReset();
        mockedSign.mockReset();
        process.env.JWT_SECRET = "test-secret";
    });

    it("registers a new user", async () => {
        mockedQuery
            .mockResolvedValueOnce({ rows: [] } as never)
            .mockResolvedValueOnce({ rows: [{ id: 7, name: "Test", email: "test@example.com" }] } as never);
        mockedHash.mockResolvedValue("hashed-password" as never);

        await expect(registerUserService("Test", "test@example.com", "password")).resolves.toMatchObject({ id: 7 });
        expect(mockedHash).toHaveBeenCalledWith("password", 10);
    });

    it("rejects duplicate email registration", async () => {
        mockedQuery.mockResolvedValueOnce({ rows: [{ id: 7 }] } as never);
        await expect(registerUserService("Test", "test@example.com", "password")).rejects.toMatchObject({ statusCode: 409 });
    });

    it("gets all users", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 7, name: "Test" }] } as never);
        await expect(getAllUsersService()).resolves.toEqual([{ id: 7, name: "Test" }]);
    });

    it("gets a user by ID", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 7, name: "Test" }] } as never);
        await expect(getUserByIdService("7")).resolves.toEqual({ id: 7, name: "Test" });
    });

    it("throws 404 for missing user", async () => {
        mockedQuery.mockResolvedValue({ rows: [] } as never);
        await expect(getUserByIdService("999")).rejects.toMatchObject({ statusCode: 404 });
    });

    it("updates a user", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 7, name: "Updated", email: "test@example.com" }] } as never);
        await expect(updateUserService("7", "Updated", "test@example.com")).resolves.toMatchObject({ name: "Updated" });
    });

    it("deletes a user", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 7, name: "Test", email: "test@example.com" }] } as never);
        await expect(deleteUserService("7")).resolves.toMatchObject({ id: 7 });
    });

    it("logs in a user and returns a JWT", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 7, name: "Test", email: "test@example.com", password: "hash", role: "admin" }] } as never);
        mockedCompare.mockResolvedValue(true as never);
        mockedSign.mockReturnValue("signed-token" as never);

        await expect(loginUserService("test@example.com", "password")).resolves.toEqual({
            user: { id: 7, name: "Test", email: "test@example.com", role: "admin" },
            token: "signed-token"
        });
    });

    it("rejects invalid login password", async () => {
        mockedQuery.mockResolvedValue({ rows: [{ id: 7, password: "hash", role: "user" }] } as never);
        mockedCompare.mockResolvedValue(false as never);

        await expect(loginUserService("test@example.com", "wrong")).rejects.toMatchObject({ statusCode: 401 });
    });
});

import { describe, expect, it, vi, beforeEach } from "vitest";
import type { NextFunction, Request, Response } from "express";

vi.mock("jsonwebtoken", () => ({
    default: {
        verify: vi.fn()
    }
}));

import jwt from "jsonwebtoken";
import { authenticateUser } from "../src/middleware/auth.middleware.js";
import { authorizeAdmin } from "../src/middleware/admin.middleware.js";
import { authorizeSelf } from "../src/middleware/authorization.middleware.js";
import { AppError } from "../src/utils/AppError.js";

const mockedVerify = vi.mocked(jwt.verify);

function makeResponse() {
    return {} as Response;
}

function makeNext() {
    return vi.fn() as unknown as NextFunction;
}

type TestRequest = Request & {
    user?: {
        id: number;
        role: "user" | "admin";
    };
};

function makeRequest(value: object): TestRequest {
    return value as unknown as TestRequest;
}

describe("AppError", () => {
    it("stores the message and status code", () => {
        const error = new AppError("Not found", 404);
        expect(error.message).toBe("Not found");
        expect(error.statusCode).toBe(404);
        expect(error.isOperational).toBe(true);
    });
});

describe("authenticateUser", () => {
    beforeEach(() => {
        mockedVerify.mockReset();
        process.env.JWT_SECRET = "test-secret";
    });

    it("authenticates an admin token", () => {
        mockedVerify.mockReturnValue({ userId: 7, role: "admin" } as never);
        const req = makeRequest({ headers: { authorization: "Bearer valid-token" } });
        const next = makeNext();

        authenticateUser(req, makeResponse(), next);

        expect(req.user).toEqual({ id: 7, role: "admin" });
        expect(next).toHaveBeenCalledWith();
    });

    it("rejects missing authorization", () => {
        const req = makeRequest({ headers: {} });
        const next = makeNext();

        authenticateUser(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
    });

    it("rejects an invalid payload", () => {
        mockedVerify.mockReturnValue({ userId: "7", role: "admin" } as never);
        const req = makeRequest({ headers: { authorization: "Bearer valid-token" } });
        const next = makeNext();

        authenticateUser(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
    });
});

describe("Admin authorization", () => {
    it("allows an admin to access the all-orders route", () => {
        const req = makeRequest({ user: { id: 7, role: "admin" } });
        const next = makeNext();

        authorizeAdmin(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith();
    });

    it("allows an admin to access admin-only order status updates", () => {
        const req = makeRequest({ user: { id: 7, role: "admin" } });
        const next = makeNext();

        authorizeAdmin(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith();
    });
});

describe("Normal user authorization", () => {
    it("forbids a normal user from listing all orders", () => {
        const req = makeRequest({ user: { id: 7, role: "user" } });
        const next = makeNext();

        authorizeAdmin(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({
            statusCode: 403,
            message: "Admin access required"
        }));
    });

    it("forbids a normal user from updating order status", () => {
        const req = makeRequest({ user: { id: 7, role: "user" } });
        const next = makeNext();

        authorizeAdmin(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({
            statusCode: 403,
            message: "Admin access required"
        }));
    });
});

describe("authorizeSelf", () => {
    it("allows access to the same user", async () => {
        const req = makeRequest({ user: { id: 7, role: "user" }, params: { id: "7" } });
        const next = makeNext();

        await authorizeSelf(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith();
    });

    it("rejects access to another user's data", async () => {
        const req = makeRequest({ user: { id: 7, role: "user" }, params: { id: "8" } });
        const next = makeNext();

        await authorizeSelf(req, makeResponse(), next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
    });
});

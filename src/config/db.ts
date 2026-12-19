import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

function getConnectionString() {
    if (process.env.DATABASE_URL) {
        return process.env.DATABASE_URL;
    }

    const user = process.env.DB_USER;
    const password = process.env.DB_PASSWORD;
    const host = process.env.DB_HOST;
    const database = process.env.DB_NAME;
    const port = process.env.DB_PORT;

    if (!user || !password || !host || !database || !port) {
        throw new Error("Database environment variables are not configured");
    }

    return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(database)}?schema=public`;
}

const globalForPrisma = globalThis as typeof globalThis & {
    prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
    adapter: new PrismaPg({
        connectionString: getConnectionString()
    })
});

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dockerfile = readFileSync(resolve(projectRoot, "Dockerfile"), "utf8");
const compose = readFileSync(resolve(projectRoot, "docker-compose.yml"), "utf8");
const dockerignore = readFileSync(resolve(projectRoot, ".dockerignore"), "utf8");

describe("Docker configuration", () => {
    it("uses Node 20 in separate build and production stages", () => {
        expect(dockerfile).toMatch(/FROM node:20 AS builder/i);
        expect(dockerfile).toMatch(/FROM node:20 AS production/i);
    });

    it("generates Prisma Client and compiles the application in the builder", () => {
        expect(dockerfile).toContain("npx prisma generate");
        expect(dockerfile).toContain("RUN npm run build");
    });

    it("copies production artifacts and starts the API on port 3000", () => {
        expect(dockerfile).toContain("npm ci --omit=dev --ignore-scripts");
        expect(dockerfile).toContain("COPY --from=builder /app/dist ./dist");
        expect(dockerfile).toContain(
            "COPY --from=builder /app/src/generated/prisma ./src/generated/prisma"
        );
        expect(dockerfile).toContain("EXPOSE 3000");
        expect(dockerfile).toContain('CMD ["npm", "start"]');
    });

    it("configures the backend to use the healthy PostgreSQL service", () => {
        expect(compose).toContain("backend:");
        expect(compose).toContain("build: .");
        expect(compose).toContain('"3000:3000"');
        expect(compose).toContain("@postgres:5432/");
        expect(compose).toContain("condition: service_healthy");
    });

    it("configures PostgreSQL health checking and persistent storage", () => {
        expect(compose).toContain("image: postgres:17");
        expect(compose).toContain("pg_isready");
        expect(compose).toContain("postgres_data:/var/lib/postgresql/data");
        expect(compose).toMatch(/volumes:\s*\n\s*postgres_data:/);
    });

    it("excludes local dependencies, secrets, and build output from Docker context", () => {
        for (const entry of ["node_modules", ".env", "dist", ".git"]) {
            expect(dockerignore.split(/\r?\n/)).toContain(entry);
        }
    });
});

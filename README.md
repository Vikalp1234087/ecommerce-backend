# E-commerce Backend API

A REST API for a small e-commerce application, built with TypeScript, Express 5, Prisma ORM 7, and PostgreSQL. It currently supports user registration and login, product catalog operations, and order creation and management.

> This repository is an application starter/project, not a production-ready commerce platform. Review the security, data migration, and operational improvement ideas below before deploying it for real customers.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database and Prisma](#database-and-prisma)
- [API reference](#api-reference)
- [Authentication and authorization](#authentication-and-authorization)
- [Tests and build](#tests-and-build)
- [Docker](#docker)
- [Contributing](#contributing)
- [Potential improvements](#potential-improvements)

## Features

- Public product listing and authenticated product details.
- Admin-only product creation, update, and deletion.
- User registration with bcrypt password hashing and JWT login.
- Authenticated user profile access and self-service profile changes.
- Authenticated order creation with product and quantity validation.
- Order items store the price at the time of purchase; order totals are calculated in integer cents.
- Admin order listing and order status updates with allowed state transitions.
- PostgreSQL persistence through Prisma's PostgreSQL driver adapter.

## Technology stack

| Component | Technology |
| --- | --- |
| Runtime | Node.js (Docker image uses Node 20) |
| Language | TypeScript, ES modules |
| HTTP | Express 5 |
| Database | PostgreSQL 17 in the provided Compose configuration |
| ORM | Prisma ORM 7 with generated Prisma Client and `@prisma/adapter-pg` |
| Authentication | JSON Web Tokens (`jsonwebtoken`) |
| Password hashing | `bcrypt` |
| Tests | Vitest |

## Architecture

The application separates HTTP concerns from data access:

1. **Express server** parses JSON and mounts versioned routers.
2. **Route middleware** handles authentication and role/self-ownership checks where required.
3. **Controllers** validate request-level input, call services, and construct HTTP responses.
4. **Services** implement application behavior and call Prisma. Order creation uses a transaction so the order and its line items are written together.
5. **Prisma Client** sends database queries through the PostgreSQL adapter.
6. **Global error middleware** maps `AppError` instances to their status codes; other errors are logged server-side and returned as a generic 500 response.

```mermaid
flowchart LR
    Client --> Express[Express server]
    Express --> Router[Versioned route]
    Router --> Middleware[Auth / authorization middleware]
    Middleware --> Controller
    Controller --> Service
    Service --> Prisma[Prisma Client + PostgreSQL adapter]
    Prisma --> PostgreSQL[(PostgreSQL)]
    Controller -. errors via next .-> ErrorHandler[Global error handler]
```

The server listens on port `3000`. API routers are mounted under `/api/v1`; `/health` is a separate health endpoint. See `src/server.ts` for the mount points and error handler.

### Project structure

```text
src/
  server.ts                 Express app, route mounting, health endpoint, errors
  config/db.ts              Prisma Client and PostgreSQL adapter setup
  controllers/              HTTP request/response handling
  middleware/               JWT authentication and authorization
  routes/                   Product, user, and order route definitions
  services/                 Domain logic and Prisma queries
  types/express.d.ts        Express request user typing
  utils/AppError.ts         Operational HTTP errors
  generated/prisma/         Generated Prisma Client (do not edit manually)
prisma/
  schema.prisma             PostgreSQL data model
 tests/                     Vitest unit tests
Dockerfile                  API image build
docker-compose.yml          PostgreSQL service and persistent volume
```

## Getting started

### Prerequisites

- Node.js 20 or a compatible modern Node.js release, plus npm.
- Docker with the Docker Compose plugin, or an existing PostgreSQL server.

### 1. Configure environment

Create a local `.env` file in the repository root. `.env` is ignored by Git; never commit database credentials or JWT secrets. For the supplied Compose database, a local development configuration can use:

```dotenv
DB_USER=ecommerce_user
DB_PASSWORD=replace-with-a-local-password
DB_NAME=ecommerce
DB_HOST=localhost
DB_PORT=5432
JWT_SECRET=replace-with-a-long-random-secret
```

The app accepts a `DATABASE_URL` instead of the separate `DB_*` values. If both are set, `DATABASE_URL` takes precedence. The Prisma runtime URL builder URL-encodes the username, password, and database name; avoid wrapping the complete URL in literal quote characters in environment values.

### 2. Start PostgreSQL

```sh
docker compose up -d postgres
```

The Compose service publishes PostgreSQL on port `5432` and persists its data in the `postgres_data` named volume. The API itself is not part of `docker-compose.yml`; by default, run the API directly on the host, where `DB_HOST=localhost` can reach the published port.

### 3. Install dependencies and generate Prisma Client

```sh
npm ci
npx prisma generate
```

The generated client is written to `src/generated/prisma`. Regenerate it after changing `prisma/schema.prisma`.

### 4. Create/synchronize the development schema

There is currently no checked-in Prisma migrations directory or seed script. For a **new local development database only**, the schema can be synchronized with:

```sh
npx prisma db push
```

Review the target database before running schema-changing commands. `db push` is not a reviewed, versioned migration workflow and should not be treated as the production deployment process. The repository does not create an initial admin account or sample product records automatically.

### 5. Run the API

```sh
npm run dev
```

The API listens at `http://localhost:3000`. Check `GET /health` to confirm that the process is running. This endpoint is not a database-readiness check.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | One database configuration is required | PostgreSQL connection URL. Takes precedence over `DB_*`. |
| `DB_USER` | If `DATABASE_URL` is unset | PostgreSQL login username. |
| `DB_PASSWORD` | If `DATABASE_URL` is unset | PostgreSQL login password. |
| `DB_HOST` | If `DATABASE_URL` is unset | PostgreSQL hostname reachable from the API process/container. |
| `DB_NAME` | If `DATABASE_URL` is unset | Database name. |
| `DB_PORT` | If `DATABASE_URL` is unset | PostgreSQL port, normally `5432`. |
| `JWT_SECRET` | For login and protected routes | Secret used to sign and verify JWTs. Keep it private and use a strong random value. |

When the API runs directly on the host with the included Compose database, the database host is generally `localhost`. When the API runs in a container on the same Compose network, use the PostgreSQL service name (`postgres`) as the host. For a database on the host and an API in Docker, configure a host-reachable address and PostgreSQL client access rules; `localhost` inside the API container refers to that container itself.

## Database and Prisma

The schema in `prisma/schema.prisma` defines four models:

- **`users`**: integer ID, name, unique email, password hash, optional creation time, and role (defaults to `user`).
- **`products`**: caller-supplied integer ID, name, and `Decimal(10,2)` price.
- **`orders`**: integer ID, user foreign key, `Decimal(10,2)` total, and status (defaults to `pending`).
- **`order_items`**: integer ID, order and product foreign keys, quantity, and purchase-time `Decimal(10,2)` price.

Relations connect users to orders, orders to order items, and products to order items. Deleting an order cascades to its order items. Products and users are referenced by existing orders/items, so their deletion can be restricted by database relations.

Order totals are computed from current product prices when an order is placed; the item price is saved as a snapshot. The application currently does not model stock/inventory, payment processing, shipping addresses, or discounts.

## API reference

All API routes are prefixed with `/api/v1`. JSON request bodies should use `Content-Type: application/json`. Protected routes require `Authorization: Bearer <token>`.

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Process health response (outside `/api/v1`) |
| `GET` | `/api/v1/products` | Public | List products |
| `GET` | `/api/v1/products/:id` | Authenticated | Get one product |
| `POST` | `/api/v1/products` | Admin | Create product |
| `PUT` | `/api/v1/products/:id` | Admin | Replace product name and price |
| `DELETE` | `/api/v1/products/:id` | Admin | Delete product |
| `POST` | `/api/v1/users/register` | Public | Register a user |
| `POST` | `/api/v1/users/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/v1/users/:id` | Authenticated, self only | Get a user profile |
| `PUT` | `/api/v1/users/:id` | Authenticated, self only | Update name and email |
| `DELETE` | `/api/v1/users/:id` | Authenticated, self only | Delete the current user |
| `POST` | `/api/v1/orders` | Authenticated | Create an order |
| `GET` | `/api/v1/orders` | Admin | List all orders |
| `GET` | `/api/v1/orders/:id` | Authenticated | Get an order (users can access their own; admins can access any) |
| `PATCH` | `/api/v1/orders/:id/status` | Admin | Change order status subject to allowed transitions |

### Example requests

Register a user:

```sh
curl -X POST http://localhost:3000/api/v1/users/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Alex Example","email":"alex@example.com","password":"choose-a-password"}'
```

Login and copy the returned `token` for protected requests:

```sh
curl -X POST http://localhost:3000/api/v1/users/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"alex@example.com","password":"choose-a-password"}'
```

List products (public):

```sh
curl http://localhost:3000/api/v1/products
```

Create an order (authenticated; use product IDs that exist):

```sh
curl -X POST http://localhost:3000/api/v1/orders \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"items":[{"productId":1,"quantity":2}]}'
```

Create a product as an admin:

```sh
curl -X POST http://localhost:3000/api/v1/products \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <admin-token>' \
  -d '{"id":1,"name":"Example product","price":19.99}'
```

Registration creates regular `user` accounts; the API has no admin-promotion endpoint. Admin credentials/roles must be provisioned through a trusted operational process. Do not expose or add a public admin role assignment to registration.

### Order status transitions

The service accepts these transitions:

```text
pending   -> confirmed | cancelled
confirmed -> shipped   | cancelled
shipped   -> delivered
delivered -> (terminal)
cancelled -> (terminal)
```

## Authentication and authorization

Login returns a JWT containing the user ID and role. Tokens expire after one day. Send the token as a bearer token to protected endpoints. The authentication middleware verifies the signature with `JWT_SECRET`; role and self-ownership checks are applied by route middleware/controllers.

Product listing is intentionally public in the current route configuration, while looking up a product by ID currently requires authentication. Review that behavior before changing route access.

## Tests and build

```sh
npm test              # Run Vitest once
npm run test:watch    # Run Vitest interactively
npm run test:coverage # Run coverage (may require adding a Vitest coverage provider)
npm run build         # TypeScript compile to dist/
npm start             # Start compiled app (run build first)
```

Tests are in `tests/` and use mocked services/Prisma behavior. They primarily verify service and middleware logic; the suite does not replace end-to-end tests against a real PostgreSQL instance. Vitest includes `tests/**/*.test.ts` according to `vitest.config.ts`.

## Docker

- `docker-compose.yml` starts **PostgreSQL only**, not the API. It uses the `DB_USER`, `DB_PASSWORD`, and `DB_NAME` values from the environment and persists its files in a named volume.
- `Dockerfile` builds and runs the API separately. It generates Prisma Client using a placeholder build-time URL; this does not configure a working runtime database connection.
- `.env` is excluded from the Docker build context. Pass runtime variables securely when starting the API container.
- If the API container and database container are on the same Compose network, configure the API's database host as `postgres`. If connecting to PostgreSQL on the host instead, use a host-reachable hostname and permit that container through PostgreSQL's access configuration.

## Contributing

Contributions are welcome. A useful contribution should:

1. Explain the problem or improvement and expected behavior in the PR description.
2. Keep credentials, tokens, and production data out of commits, issues, and logs.
3. Add or update tests for changed behavior.
4. Run `npm test` and `npm run build` before submitting.
5. Update this README or API examples when routes, configuration, or operational behavior changes.
6. Avoid editing files under `src/generated/prisma/` directly; update the Prisma schema and regenerate the client instead.

For database changes, include a safe migration strategy and explain how a clean development database can be initialized. Avoid relying on destructive `db push` operations for production data.

## Potential improvements

Good follow-up issues for contributors include:

### API design and validation

- Add a shared request-validation library/schema layer (for example, Zod) and consistently validate IDs, emails, prices, quantities, and request-body shapes.
- Document response schemas, error formats, and status codes; generate an OpenAPI specification and interactive API docs.
- Add pagination, filtering, and search to product and order list endpoints rather than returning all records.
- Decide whether product details should be public, and make list/detail authorization consistent with that product policy.
- Return consistent resource representations and avoid sending internal model fields unintentionally.

### Security and account management

- Add rate limiting and abuse protection to registration and login; consider account lockout or monitoring for repeated failures.
- Use a secure, validated configuration layer that fails early when required environment variables are absent and never logs secrets.
- Define an audited, documented process for creating the first admin and managing roles safely.
- Add security headers, request-size limits, and production-appropriate CORS policy if browser clients need cross-origin access.
- Consider token revocation/refresh strategy, password policy, and account recovery before production use.

### Data correctness and commerce behavior

- Introduce Prisma migrations and a reviewed deployment workflow; add development-only seed data without hard-coded production credentials.
- Add inventory/reservation handling and ensure order creation cannot oversell when concurrent requests arrive.
- Make status changes concurrency-safe, for example with transactional conditional updates, and add an order status audit history.
- Clarify duplicate product handling in a single order and validate/cap item quantities and order totals.
- Plan payment integration as a separate, idempotent workflow; do not treat an order record alone as a completed payment.
- Decide deletion/retention behavior for users and products referenced by historical orders.

### Reliability, testing, and operations

- Add integration tests for HTTP routes, error mapping, authorization boundaries, and a disposable PostgreSQL test database.
- Add a database readiness check and graceful shutdown that closes the HTTP server and Prisma connections cleanly.
- Improve database error mapping: preserve 404 for missing records, but avoid turning every update/delete database failure into “not found.”
- Add structured logging, request IDs, metrics, and an operational health/readiness endpoint without leaking sensitive data.
- Configure and run a coverage provider; add linting and formatting checks to CI.
- Add a complete Compose profile for API plus database, with health checks and secure local-only defaults.
- Exclude database dumps and other bulky/private artifacts from Docker build context; document backup and restore procedures.

## License

No license file is currently included. Add a license before redistributing this project or accepting contributions under specific reuse terms.

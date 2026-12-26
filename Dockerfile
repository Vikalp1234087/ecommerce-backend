
# =================================
# Stage 1: Builder
# =================================
FROM node:20 AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies
RUN npm ci

# Copy source code and Prisma configuration
COPY . .

# Generate Prisma Client
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public" npx prisma generate

# Compile TypeScript
RUN npm run build


# =================================
# Stage 2: Production
# =================================
FROM node:20 AS production

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev --ignore-scripts

# Copy compiled application
COPY --from=builder /app/dist ./dist

# Copy generated Prisma Client
COPY --from=builder /app/src/generated/prisma ./src/generated/prisma

EXPOSE 3000

CMD ["npm", "start"]

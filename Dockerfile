FROM node:20

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Prisma requires a datasource URL during generation; no database connection
# is made during this build step.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public" npx prisma generate

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]

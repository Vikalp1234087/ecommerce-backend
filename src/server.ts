
import express from "express";
import type { Request, Response } from "express";

import { AppError } from "./utils/AppError.js";
import productRoutes from "./routes/product.routes.js";
import userRoutes from "../src/routes/user.routes.js";
import orderRoutes from "./routes/order.routes.js";

const app = express();

app.use(express.json());

// Register product routes
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/orders", orderRoutes);

// Health check
app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
        message: "Your backend is running",
        status: "ok"
    });
});

// Global error handler
app.use((err: Error, req: Request, res: Response, next: express.NextFunction) => {
    console.error(err);

    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            message: err.message
        });
    }

    res.status(500).json({
        message: "Internal server error"
    });
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});

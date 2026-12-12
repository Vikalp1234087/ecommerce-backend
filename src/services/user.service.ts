
import { pool } from "../config/db.js";
import bcrypt from "bcrypt";
import { AppError } from "../utils/AppError.js";
import jwt from "jsonwebtoken";


export const registerUserService = async (
    name: string,
    email: string,
    password: string
) => {

    // 1. Check whether email already exists
    const existingUser = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email]
    );


    if (existingUser.rows.length > 0) {
        throw new AppError("Email already registered", 409);
    }

    // 2. Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Insert user into database
    const result = await pool.query(
        `INSERT INTO users (name, email, password)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [name, email, hashedPassword]
    );
    console.log("pool query is successful",result);

    // 4. Return newly created user
    return result.rows[0];
};

export const getAllUsersService = async () => {
    const result = await pool.query(
        `SELECT id, name, email, created_at
         FROM users
         ORDER BY id`
    )

    return result.rows;
}

export const getUserByIdService = async (id : String) =>{
    const result = await pool.query(
        `SELECT id, name, email, created_at
         FROM users
         WHERE id = $1`,
        [id]
    );

    if(result.rows.length === 0){
        throw new AppError("User not found", 404);
    }

    return result.rows[0];
}


export const updateUserService = async (
    id: string,
    name: string,
    email: string
) => {
    const result = await pool.query(
        `UPDATE users
         SET name = $1, email = $2
         WHERE id = $3
         RETURNING id, name, email, created_at`,
        [name, email, id]
    );

    if (result.rows.length === 0) {
        throw new AppError("User not found", 404);
    }

    return result.rows[0];
};


export const deleteUserService = async (id: string) => {
    const result = await pool.query(
        `DELETE FROM users
         WHERE id = $1
         RETURNING id, name, email`,
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError("User not found", 404);
    }

    return result.rows[0];
};


export const loginUserService = async (
     email: string,
    password: string
) => {
   const result = await pool.query(
        `SELECT id, name, email, password, role
        FROM users
        WHERE email = $1`,
        [email]
    );

    if (result.rows.length === 0) {
        throw new AppError("Invalid email or password", 401);
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
    }

    // 3. Generate JWT
    const token = jwt.sign(
        {
            userId: user.id,
            role: user.role
        },
        process.env.JWT_SECRET!,
        {
            expiresIn: "1d"
        }
    );

    // 4. Return user information and token
    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        },
        token
    };
}
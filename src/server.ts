import express from 'express';
import type { Request, Response } from 'express';
import {pool} from "./config/db.js";
import {AppError} from "./utils/AppError.js"

const app  = express();
app.use(express.json());

app.get('/health' ,(req : Request,res : Response)=>{
        res.status(200).json({
            message : "your backend is running on port ",
            status: "ok"
        });
} );

interface Products {
    id:number,
    name:string,
    price:number,
    description:string,
    stock:number,
    category:string,
}
const products:Products[] =[];

app.get('/api/v1/products',async (req,res,next)=>{
    try {
        const result = await pool.query(
            "SELECT id, name, price FROM products"
        );

        res.status(200).json({
            products : result.rows
        })
    }catch(error){
       next(error);
    }
})

app.get('/api/v1/products/:id', async(req,res,next) => {
    const id = req.params.id;

    try{
        const result = await pool.query(
            "SELECT id,name,price FROM products where id = $1",[id]
        );

        //console.log(result);

        if(result.rows.length === 0){
           throw new AppError("Product not found", 404);
        }

        res.status(200).json({
        product: result.rows[0]
        });
    }catch(error){
        next(error);
    }

    

})

app.post('/api/v1/products', async(req,res,next) => {

    try{

        const { id, name, price } = req.body;

        if (!id || !name || price === undefined) {
            return res.status(400).json({
                message: "ID, name and price are required"
            });
        }
        if(price<0){
            return res.status(400).json({
                message:"Invalid Price "
            })
        }

        const trimmedname = name.trim();
        
        if(trimmedname.length == 0)
            {
                throw new AppError("Product not found", 400);
            }
        const result = await pool.query(`INSERT INTO products (id,name ,price) values  ($1,$2,$3) RETURNING  *`,[id,trimmedname,price]);
        //nsole.log(result);
        res.status(201).json({
            message:"Product created successfully",
            product:result.rows[0]
        })

    }catch(error){

        next(error);
    }
    
})

app.put('/api/v1/products/:id',async(req,res,next) => {

    try {

        const productid = req.params.id;
        const {name, price} = req.body;

        // Check required fields
        if (typeof name !== "string" || price === undefined) {
            return res.status(400).json({
                message: "Name and price are required"
            });
        }

        // Check product name
        const trimmedname = name.trim();

        if (trimmedname.length === 0) {
            throw new AppError("Product not found", 404);
        }

        // Check price
        if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
            return res.status(400).json({
                message: "Price must be a valid non-negative number"
            });
        }
        
    
        const result = await pool.query(
        `UPDATE products
        SET name = $1, price = $2
        WHERE id = $3
        RETURNING *`,
        [trimmedname, price, productid]
    );

        if (result.rows.length === 0) {
        return res.status(500).json({
            message: "Product not found"
        });
    }

        res.status(200).json({
            message:"value updated successfully",
            product : result.rows[0]
        })

    }catch(error){
        next(error);
    }
    

})

app.delete('/api/v1/products/:id',async(req,res,next) => {

    try {

        const productid = req.params.id;
        
        
    
        const result = await pool.query(
        `delete from products
        where id = $1
        returning *;`,
        [ productid]
    );

        if (result.rows.length === 0) {
            throw new AppError("Product not found", 404);
        }

        res.status(200).json({
            message:"value deleted successfully",
            product : result.rows[0]
        })

    }catch(error){
        next(error);
    }
    

})

app.use((err: Error, req: Request, res: Response, next: express.NextFunction) => {
    console.error(err);

    console.log("Is AppError?", err instanceof AppError);


    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            message: err.message
        });
    }

    res.status(500).json({
        message: "Internal server error"
    });
});

app.listen(3000,()=>{
    console.log("server running on port 3000");
})
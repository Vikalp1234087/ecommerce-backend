import express from 'express';
import type { Request, Response } from 'express';
import {pool} from "./config/db.js";

const app  = express();

app.get('/health' ,(req : Request,res : Response)=>{
        res.send(200).json({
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

app.get('/api/v1/products',async (req,res)=>{
    try {
        const result = await pool.query(
            "SELECT id, name, price FROM products"
        );

        res.status(200).json({
            products : result.rows
        })
    }catch(error){
        console.error("Error fetching products:", error);

        res.status(500).json({
      message: "Internal server error"
    });
    }
})

app.get('/api/v1/products/:id', async(req,res) => {
    const id = req.params.id;

    try{
        const result = await pool.query(
            "SELECT id,name,price FROM products where id = $1",[id]
        );

        if(result.rows.length === 0){
            return res.status(404).json({
            message: "Product not found"
        });
        }

        res.status(200).json({
        product: result.rows[0]
        });
    }catch(error){
        console.error(error);
        res.status(500).json({
        message: "Internal server error"
        });
    }

    

})

app.listen(3000,()=>{
    console.log("server running on port 3000");
})
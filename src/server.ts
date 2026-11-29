import express from 'express';
import type { Request, Response } from 'express';

const app  = express();

app.get('/health' ,(req : Request,res : Response)=>{
        res.send(200).json({
            message : "your backend is running on port ",
            status: "ok"
        });
} );

app.listen(3000,()=>{
    console.log("server running on port 3000");
})
import express from "express";
import { config } from "dotenv";

config();

const PORT = process.env.PORT || 3000
const app = express();

app.use(express.json());

app.get("/",(req,res)=>{
    res.status(200).json({
        'success':true
    })
})

app.listen(PORT,()=>{
    console.log(`Server started at port ${PORT}`);
})
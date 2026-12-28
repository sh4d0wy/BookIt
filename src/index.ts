import express, { type NextFunction, type Request, type Response } from "express";
import { config } from "dotenv";
import { createMemoryRepositories } from "./repositories/memory/index.ts";
import { readSnapshot } from "./repositories/memory/snapshot.ts";
import eventRouter from "./routes/eventRouter.ts";
import venueRouter from "./routes/venueRouter.ts";
import showRouter from "./routes/showRouter.ts";
import { HttpError } from "./utils/error.ts";

config();

const PORT = process.env.PORT || 3000
const repositories = createMemoryRepositories(readSnapshot());

const app = express();

app.use(express.json());

app.get("/health",async (req,res)=>{
    const curr = new Date();
    res.status(200).json({
        'success':true,
        'health':'running',
        'timestamp':curr.toISOString()
    })
})

app.use("/api/v1/events",eventRouter);
app.use("/api/v1/venues",venueRouter)
app.use("/api/v1/shows",showRouter);

//No route matched
app.use((req,res)=>{
    throw new HttpError("Route not found",404,"NOT_FOUND");
})

//Global error handler, express needs all 4 parameters to treat it as one
app.use((err:unknown,req:Request,res:Response,next:NextFunction)=>{
    if(res.headersSent) return next(err);

    if(err instanceof HttpError){
        return res.status(err.statusCode).json({ success:false, code:err.code, message:err.message });
    }

    //Express's own errors, like malformed JSON, carry a 4xx status
    const { status } = (err ?? {}) as { status?: number };
    if(status && status >= 400 && status < 500){
        return res.status(status).json({ success:false, code:"INVALID_REQUEST", message:"Invalid request" });
    }

    console.error(err);
    res.status(500).json({ success:false, code:"INTERNAL_ERROR", message:"Something went wrong" });
})

app.listen(PORT,()=>{
    console.log(`Server started at port ${PORT}`);
})
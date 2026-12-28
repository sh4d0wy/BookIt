import express from "express";
import { config } from "dotenv";
import { createMemoryRepositories } from "./repositories/memory/index.ts";
import { readSnapshot } from "./repositories/memory/snapshot.ts";
import eventRouter from "./routes/eventRouter.ts";
import venueRouter from "./routes/venueRouter.ts";
import showRouter from "./routes/showRouter.ts";

config();

const PORT = process.env.PORT || 3000
const repositories = createMemoryRepositories(readSnapshot());

const app = express();

app.use(express.json());

app.get("/health",async (req,res)=>{
    res.status(200).json({
        'success':true,
        'health':'running',
        'timestampt':Date.now()*1000
    })
})

app.use("/api/v1/events",eventRouter);
app.use("/api/v1/venues",venueRouter)
app.use("/api/v1/shows",showRouter);

app.listen(PORT,()=>{
    console.log(`Server started at port ${PORT}`);
})
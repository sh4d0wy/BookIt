import express from "express";
import { config } from "dotenv";
import { createMemoryRepositories } from "./repositories/memory/index.ts";
import { readSnapshot } from "./repositories/memory/snapshot.ts";
import {createEventsRouter} from "./routes/eventRouter.ts";
import venueRouter from "./routes/venueRouter.ts";
import showRouter from "./routes/showRouter.ts";
import { errorHandler, HttpError } from "./utils/error.ts";
import { requestLogger } from "./utils/logger.ts";

config();

const PORT = process.env.PORT || 3000
const repositories = createMemoryRepositories(readSnapshot());

const app = express();

//before express.json, so malformed JSON is logged too
app.use(requestLogger);
app.use(express.json());

app.get("/health",async (req,res)=>{
    const curr = new Date();
    res.status(200).json({
        'success':true,
        'health':'running',
        'timestamp':curr.toISOString()
    })
})

app.use("/api/v1/events",createEventsRouter(repositories.events,repositories.shows));
app.use("/api/v1/venues",venueRouter)
app.use("/api/v1/shows",showRouter);

//No route matched
app.use((req,res)=>{
    throw new HttpError("Route not found",404,"NOT_FOUND");
})

app.use(errorHandler);

app.listen(PORT,()=>{
    console.log(`Server started at port ${PORT}`);
})
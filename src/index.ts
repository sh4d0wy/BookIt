import express from "express";
import { config } from "dotenv";
import { createMemoryRepositories } from "./repositories/memory/index.ts";
import { readSnapshot } from "./repositories/memory/snapshot.ts";

config();

const PORT = process.env.PORT || 3000
const repositories = createMemoryRepositories(readSnapshot());

const app = express();

app.use(express.json());

app.get("/",async (req,res)=>{
    const all_shows = await repositories.shows.list();
    res.status(200).json({
        'success':true,
        'shows':all_shows
    })
})

app.listen(PORT,()=>{
    console.log(`Server started at port ${PORT}`);
})
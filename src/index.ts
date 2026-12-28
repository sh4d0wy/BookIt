import express from "express";
import { config } from "dotenv";
import { createMemoryRepositories } from "./repositories/memory/index.ts";
import { seed } from "./seed.ts";

config();

const PORT = process.env.PORT || 3000
const SEED_EVENTS = Number(process.env.SEED_EVENTS || 0);
if (!Number.isInteger(SEED_EVENTS) || SEED_EVENTS < 0) {
    throw new Error("SEED_EVENTS must be a whole number, 0 or more");
}

const repositories = createMemoryRepositories();
if (SEED_EVENTS > 0) {
    await seed(repositories, SEED_EVENTS);
    console.log(`Seeded ${SEED_EVENTS} events`);
}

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
import { Router } from "express";
import { eventsHandler } from "../services/eventsService.ts";
import type { Event, Repository } from "../repositories/types.ts";

export function createEventsRouter(events:Repository<Event>){
    const router = Router();
    const handler = eventsHandler(events);
    
    router.get("/",handler.getAllEvents);
    router.get("/:id",handler.getEventById)
    router.post("/",(req,res)=>{
        res.send("hello");
    })

    return router;
}


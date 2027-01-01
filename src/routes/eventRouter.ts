import { Router } from "express";
import { eventsHandler } from "../handlers/eventsHandler.ts";
import { createEventsService } from "../services/eventsService.ts";
import type { Event, Repository, Show } from "../repositories/types.ts";

export function createEventsRouter(events:Repository<Event>,shows:Repository<Show>){
    const router = Router();
    const handler = eventsHandler(createEventsService(events,shows));
    
    router.get("/",handler.getAllEvents);
    router.get("/:id",handler.getEventById)
    router.post("/",handler.postEvents);
    router.get("/:id/shows",handler.getAllShowsOfEvent);
    return router;
}


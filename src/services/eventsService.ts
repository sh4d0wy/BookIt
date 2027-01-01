import type z from "zod";
import type { Event, Repository, Show } from "../repositories/types.ts";
import { HttpError } from "../utils/error.ts";
import type { createEventSchema, eventQueryScehma } from "../utils/zod/eventValidators.ts";

export function createEventsService(events:Repository<Event>,shows:Repository<Show>){
    async function getById(id:string){
        const event = await events.getById(id);
        if(!event){
            throw new HttpError("Event Not Found",404,"NOT_FOUND");
        }
        return event;
    }

    return {
        getById,
        async list({category,sort}:z.infer<typeof eventQueryScehma>){
            const allEvents = await events.list(category?{category}:{});
            if(sort) allEvents.sort((a,b)=>a[sort].localeCompare(b[sort]));
            return allEvents;
        },
        async create(data:z.infer<typeof createEventSchema>){
            return events.create({ ...data, createdAt:new Date().toISOString() });
        },
        async listShows(eventId:string){
            await getById(eventId); //404 for an unknown event, not an empty list
            return shows.list({eventId});
        }
    }
}

export type EventsService = ReturnType<typeof createEventsService>;

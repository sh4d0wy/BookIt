import type { Request, Response } from "express";
import type { Event, Repository, Show } from "../repositories/types.ts";
import { HttpError } from "../utils/error.ts";
import { createEventSchema, eventQueryScehma } from "../utils/zod/eventValidators.ts";
import z from "zod";

export const eventsHandler = (events:Repository<Event>,shows:Repository<Show>)=>{
    return{
        async getAllEvents(req:Request,res:Response){
            const {category,sort} = eventQueryScehma.parse(req.query);

            const allEvents = await events.list(category?{category}:{})
            if(sort) allEvents.sort((a,b)=>a[sort].localeCompare(b[sort]));

            return res.status(200).json({
                "success":true,
                "totalEvents": allEvents.length,
                "events":allEvents
            })
        },
        async getEventById(req:Request,res:Response){
            const id = req.params?.id;
            const {data,error} = z.uuid().safeParse(id);

            if(error){
                throw new HttpError("Invalid Id",400,"VALIDATION_ERROR")
            }

            const eventById = await events.getById(data)

            if(!eventById){
                throw new HttpError("Event Not Found",404,"NOT_FOUND");
            }
            return res.status(200).json({
                "success":true,
                "event":eventById
            })
        },
        async postEvents(req:Request,res:Response){
            //a ZodError thrown here becomes a 400 in errorHandler
            const data = createEventSchema.parse(req.body);
            const event = await events.create({ ...data, createdAt:new Date().toISOString() });
            return res.status(201).json({
                "success":true,
                "event":event
            })
        },
        async getAllShowsOfEvent(req:Request,res:Response){
            const id = req.params.id;
            const {data:eventId,error} = z.uuid().safeParse(id);
            if(error){
                throw new HttpError("Invalid ID",400,"INVALID_ID");
            }
            const showsById = (await shows.list({eventId}));
            
            return res.status(200).json({
                    success:true,
                    totalShows:showsById.length,
                    shows:showsById    
            })
            
        }
    }
}

import type { Request, Response } from "express";
import type { Event, Repository } from "../repositories/types.ts";
import { HttpError } from "../utils/error.ts";
import { createEventSchema } from "../utils/zod/eventValidators.ts";
import z from "zod";

export const eventsHandler = (events:Repository<Event>)=>{
    return{
        async getAllEvents(req:Request,res:Response){
            const allEvents = await events.list();
            return res.status(200).json({
                "success":true,
                "totalEvents": allEvents.length,
                "events":allEvents
            })
        },
        async getEventById(req:Request,res:Response){
            const id = req.params?.id;
            const {error} = z.uuid().safeParse(id);

            if(error){
                throw new HttpError("Invalid Id",400,"VALIDATION_ERROR")
            }

            const eventById = (await events.list()).filter((a)=>{
                return a.id === id;
            });

            if(eventById.length==0){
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
        }
    }
}

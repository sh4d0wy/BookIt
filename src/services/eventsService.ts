import type { Request, Response } from "express";
import type { Event, Repository } from "../repositories/types.ts";
import { HttpError } from "../utils/error.ts";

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
            const eventById = (await events.list()).filter((a)=>{
                return a.id === id;
            });

            if(eventById.length==0){
                throw new HttpError("Event Not Found",404,"INVALID_ID");
            }
            return res.status(200).json({
                "success":true,
                "event":eventById
            })
        }
    }
}

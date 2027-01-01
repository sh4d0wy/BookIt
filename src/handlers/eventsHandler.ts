import type { Request, Response } from "express";
import z from "zod";
import type { EventsService } from "../services/eventsService.ts";
import { HttpError } from "../utils/error.ts";
import { createEventSchema, eventQueryScehma } from "../utils/zod/eventValidators.ts";

//baseUrl is where the router is mounted, so links follow the prefix
const withLinks = <T extends { id:string }>(req:Request,event:T)=>(
    { ...event, links:{ shows:`${req.baseUrl}/${event.id}/shows` } }
);

export const eventsHandler = (service:EventsService)=>{
    return{
        async getAllEvents(req:Request,res:Response){
            const events = await service.list(eventQueryScehma.parse(req.query));

            return res.status(200).json({
                "success":true,
                "totalEvents": events.length,
                "events":events.map((event)=>withLinks(req,event))
            })
        },
        async getEventById(req:Request,res:Response){
            const {data,error} = z.uuid().safeParse(req.params.id);
            if(error){
                throw new HttpError("Invalid Id",400,"VALIDATION_ERROR")
            }

            return res.status(200).json({
                "success":true,
                "event":withLinks(req,await service.getById(data))
            })
        },
        async postEvents(req:Request,res:Response){
            //a ZodError thrown here becomes a 400 in errorHandler
            const data = createEventSchema.parse(req.body);

            return res.status(201).json({
                "success":true,
                "event":withLinks(req,await service.create(data))
            })
        },
        async getAllShowsOfEvent(req:Request,res:Response){
            const {data,error} = z.uuid().safeParse(req.params.id);
            if(error){
                throw new HttpError("Invalid ID",400,"INVALID_ID");
            }
            const shows = await service.listShows(data);

            return res.status(200).json({
                success:true,
                totalShows:shows.length,
                shows:shows
            })
        }
    }
}

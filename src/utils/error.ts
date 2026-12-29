import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class HttpError extends Error{
    public statusCode:number;
    public code:string;
    constructor(message:string,statusCode:number,code:string){
        super(message);
        this.statusCode = statusCode
        this.code = code;
    }
}

//Global error handler (err is important because express treats it as global error handler)
export function errorHandler(err:unknown,req:Request,res:Response,next:NextFunction){
    if(res.headersSent) return next(err);

    if(err instanceof HttpError){
        return res.status(err.statusCode).json({ success:false, code:err.code, message:err.message });
    }
    if(err instanceof ZodError){
        const errors = err.issues.map((issue)=>({ field:issue.path.join("."), message:issue.message }));
        return res.status(400).json({ success:false, code:"VALIDATION_ERROR", message:"Invalid request body", errors });
    }
    //Express's own errors
    const { status } = (err ?? {}) as { status?: number };
    if(status && status >= 400 && status < 500){
        return res.status(status).json({ success:false, code:"INVALID_REQUEST", message:"Invalid request" });
    }

    console.error(err);
    res.status(500).json({ success:false, code:"INTERNAL_ERROR", message:"Something went wrong" });
}
